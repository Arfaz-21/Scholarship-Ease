import hashlib
import io
import json
import os
import secrets
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
from threading import Lock

from cryptography.fernet import Fernet
from fastapi import (
    APIRouter,
    Depends,
    Form,
    HTTPException,
    Request,
    Response,
    UploadFile,
)
from pydantic import BaseModel, Field, ValidationError

from karnataka_awards import karnataka_awards
from national_awards import additional_national, national_awards, route_metadata
from scholar_extract import extract, pages
from scholar_rules import (
    DOCS,
    KEYS,
    MASK,
    Award,
    clean,
    combined_expiry,
    demos,
    destination,
    migrate,
)
from scholar_snapshot import student_snapshot

router = APIRouter(prefix="/api/v1/ease")
ROOT = Path(os.getenv("SCHOLAR_HOME", Path.home() / ".scholarease"))
LOCAL = os.getenv("SCHOLAR_LOCAL") == "1"
ocr_lock = Lock()


def cipher():
    return Fernet(
        os.environ["SCHOLAR_KEY"].encode()
        if os.getenv("SCHOLAR_KEY")
        else (ROOT / "key").read_bytes()
    )


@contextmanager
def database():
    db = sqlite3.connect(ROOT / "private.sqlite", timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    db.execute("PRAGMA secure_delete=ON")
    try:
        with db:
            yield db
    finally:
        db.close()


def init():
    ROOT.mkdir(mode=0o700, parents=True, exist_ok=True)
    if not os.getenv("SCHOLAR_KEY"):
        if not LOCAL:
            raise RuntimeError(
                "Supply SCHOLAR_KEY or explicitly enable SCHOLAR_LOCAL=1 for synthetic loopback development."
            )
        if not (ROOT / "key").exists():
            with open(
                os.open(ROOT / "key", os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "wb"
            ) as f:
                f.write(Fernet.generate_key())
    cipher()
    with database() as db:
        db.executescript(
            """
        CREATE TABLE IF NOT EXISTS accounts(id INTEGER PRIMARY KEY AUTOINCREMENT, login TEXT UNIQUE, salt BLOB, digest BLOB, admin INTEGER DEFAULT 0, state BLOB, rev INTEGER DEFAULT 0, touched REAL);
        CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, owner INTEGER REFERENCES accounts ON DELETE CASCADE, expires REAL);
        CREATE TABLE IF NOT EXISTS files(owner INTEGER REFERENCES accounts ON DELETE CASCADE, kind TEXT, data BLOB, PRIMARY KEY(owner,kind));
        CREATE TABLE IF NOT EXISTS catalogue(id TEXT PRIMARY KEY, record TEXT);
        CREATE TABLE IF NOT EXISTS audit(actor INTEGER, action TEXT, stamp REAL);
        CREATE TABLE IF NOT EXISTS attempts(client TEXT, stamp REAL);
        """
        )
        for a in [
            *demos(),
            *national_awards(),
            *additional_national(),
            *karnataka_awards(),
        ]:
            db.execute(
                "INSERT OR IGNORE INTO catalogue VALUES (?,?)",
                (a.id, a.model_dump_json()),
            )
        prune(db)


def prune(db):
    now = time.time()
    db.execute("DELETE FROM sessions WHERE expires<?", (now,))
    db.execute("DELETE FROM attempts WHERE stamp<?", (now - 600,))
    db.execute("DELETE FROM accounts WHERE admin=0 AND touched<?", (now - 180 * 86400,))
    db.execute("DELETE FROM audit WHERE stamp<?", (now - 90 * 86400,))


def audit(db, uid, action):
    db.execute("INSERT INTO audit VALUES(?,?,?)", (uid, action, time.time()))


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def seal(state):
    return cipher().encrypt(json.dumps(state).encode())


def require(test, message="Invalid request", code=400):
    if not test:
        raise HTTPException(code, message)


class Credentials(BaseModel):
    username: str = Field(pattern=r"^[a-zA-Z0-9_.-]{3,48}$")
    password: str = Field(min_length=12, max_length=128)


@router.post("/register")
@router.post("/login")
def authenticate(c: Credentials, request: Request):
    login = digest(c.username.lower())
    client = digest(request.client.host)
    with database() as db:
        prune(db)
        db.execute("INSERT INTO attempts VALUES(?,?)", (client, time.time()))
        attempts = db.execute(
            "SELECT count(*) FROM attempts WHERE client=?", (client,)
        ).fetchone()[0]
    require(attempts <= 25, "Try again in ten minutes", 429)
    with database() as db:
        row = db.execute("SELECT * FROM accounts WHERE login=?", (login,)).fetchone()
        salt = row["salt"] if row else secrets.token_bytes(16)
        key = hashlib.scrypt(
            c.password.encode(), salt=salt, n=2**15, r=8, p=3, maxmem=67108864
        )
        if request.url.path.endswith("/register"):
            require(not row, "Choose another username", 409)
            state = dict(profile={}, sources={}, work={}, docs={}, onboard=False)
            uid = db.execute(
                "INSERT INTO accounts(login,salt,digest,state,touched) VALUES(?,?,?,?,?)",
                (login, salt, key, seal(state), time.time()),
            ).lastrowid
        else:
            require(
                row and secrets.compare_digest(row["digest"], key),
                "Check your credentials",
                401,
            )
            uid = row["id"]
        token = secrets.token_urlsafe(32)
        db.execute("UPDATE accounts SET touched=? WHERE id=?", (time.time(), uid))
        db.execute(
            "INSERT INTO sessions VALUES(?,?,?)",
            (digest(token), uid, time.time() + 3600),
        )
        audit(db, uid, "signed in")
        return {"token": token}


def current(request: Request):
    token = digest(request.headers.get("authorization", "").removeprefix("Bearer "))
    with database() as db:
        user = db.execute(
            "SELECT accounts.*,token FROM sessions JOIN accounts ON accounts.id=owner WHERE token=? AND expires>?",
            (token, time.time()),
        ).fetchone()
    require(user, "Please sign in again", 401)
    return user


def student(u=Depends(current)):
    require(not u["admin"], "Student account required", 403)
    return u


def read(u):
    return migrate(json.loads(cipher().decrypt(u["state"])))


def save(db, u, state, revision, action):
    require(
        db.execute(
            "UPDATE accounts SET state=?,rev=rev+1 WHERE id=? AND rev=?",
            (seal(state), u["id"], revision),
        ).rowcount
        and revision == u["rev"],
        "Workspace changed. Refresh and retry.",
        409,
    )
    audit(db, u["id"], action)


@router.post("/logout")
def logout(u=Depends(current)):
    with database() as db:
        db.execute("DELETE FROM sessions WHERE token=?", (u["token"],))


@router.delete("/account")
def delete(u=Depends(student)):
    with database() as db:
        db.execute("DELETE FROM accounts WHERE id=?", (u["id"],))
        audit(db, u["id"], "deleted account")


@router.get("/snapshot")
def snapshot(u=Depends(current), include_demo: bool = True):
    with database() as db:
        awards = [
            route_metadata(Award.model_validate_json(r[0]))
            for r in db.execute("SELECT record FROM catalogue")
        ]
    if u["admin"]:
        return dict(admin=True, awards=awards)
    state = read(u)
    return student_snapshot(state, awards, u["rev"], include_demo)


@router.post("/documents")
def upload(
    file: UploadFile,
    kind: str = Form(),
    consent: bool = Form(),
    assist: bool = Form(False),
    rev: int = Form(),
    u=Depends(student),
):
    require(
        consent and (kind in DOCS or kind == "Auto"),
        "Select a document and consent to processing",
    )
    suffix = (file.filename or "").split(".")[-1].lower()
    require(suffix in ("pdf", "jpg", "jpeg", "png"), "Choose PDF, JPG or PNG")
    data = file.file.read(5 * 1024 * 1024 + 1)
    require(0 < len(data) <= 5 * 1024 * 1024, "Maximum size is 5 MB")
    state = read(u)
    fingerprint = hashlib.sha256(data).hexdigest()
    require(
        all(d["hash"] != fingerprint for d in state["docs"].values()),
        "Already uploaded",
        409,
    )
    require(ocr_lock.acquire(False), "Processor busy. Please retry.", 429)
    try:
        values, analysis = extract(kind, data, suffix, assist)
    except Exception:
        raise HTTPException(
            400, "Unreadable file. Use an image up to 16 MP or a PDF up to four pages."
        )
    finally:
        ocr_lock.release()
    if kind == "Auto":
        kind = analysis.get("detected")
        require(
            kind in DOCS, "Could not determine the type. Select it manually and retry."
        )
        require(
            kind not in state["docs"],
            f"{kind} already exists. Select that type explicitly to replace it.",
            409,
        )
    detach(state, kind)
    state["docs"][kind] = dict(
        values=values,
        analysis=analysis,
        status="Verification required",
        suffix=suffix,
        hash=fingerprint,
        consented=time.time(),
    )
    with database() as db:
        save(db, u, state, rev, "consented upload")
        db.execute(
            "INSERT OR REPLACE INTO files VALUES(?,?,?)",
            (u["id"], kind, cipher().encrypt(data)),
        )

    return {"kind": kind}


def detach(state, kind):
    state["docs"].pop(kind, None)
    for key, source in list(state["sources"].items()):
        if source == kind:
            del state["sources"][key]
            state["profile"].pop(key, None)


@router.get("/preview")
def preview(kind: str, page: int = 0, u=Depends(student)):
    require(kind in read(u)["docs"], "No file", 404)
    with database() as db:
        row = db.execute(
            "SELECT data FROM files WHERE owner=? AND kind=?", (u["id"], kind)
        ).fetchone()
        require(row, "No file", 404)
        audit(db, u["id"], "preview")
    data = cipher().decrypt(row[0])
    with ocr_lock:
        images = list(pages(data, read(u)["docs"][kind]["suffix"]))
    require(0 <= page < len(images))
    buf = io.BytesIO()
    images[page].save(buf, "PNG")
    return Response(
        buf.getvalue(), media_type="image/png", headers={"X-Pages": str(len(images))}
    )


@router.delete("/documents")
def remove(kind: str, rev: int, u=Depends(student)):
    state = read(u)
    detach(state, kind)
    with database() as db:
        save(db, u, state, rev, "removed document")
        db.execute("DELETE FROM files WHERE owner=? AND kind=?", (u["id"], kind))


def validated(key, value):
    try:
        return clean(key, value)
    except ValueError:
        raise HTTPException(400, f"Check the value for {key}")


@router.put("/profile")
def verify(body: dict, rev: int, u=Depends(student)):
    state = read(u)
    kind = body.get("kind")
    require(kind is None or isinstance(kind, str))
    require(isinstance(body.get("choices", {}), dict))
    doc = state["docs"].get(kind)
    require(kind is None or doc)
    if not kind:
        state["onboard"] = True
    values = body.get("values", {})
    require(isinstance(values, dict))
    if doc:
        require(set(values) == set(doc["values"]), "Review every field")
    for key, value in values.items():
        require(doc or key in KEYS)
        v = validated(key, value) if value is not None else None
        if doc:
            if v != doc["values"][key] and doc.get("analysis"):
                doc["analysis"]["sources"][key] = "Manual correction"
                doc["analysis"].get("evidence", {}).pop(key, None)
            doc["values"][key] = v
            key = destination(kind, key)
            if v is None and state["sources"].get(key) == kind:
                require(
                    body.get("choices", {}).get(key) == "keep",
                    f"Keep the verified {key} or update it in Profile",
                )
                state["sources"][key] = "Manual"
            if key not in KEYS or v is None:
                continue
            if key in state["profile"] and state["profile"][key] != v:
                choice = body.get("choices", {}).get(key)
                require(choice in ("keep", "replace"), f"Resolve conflict for {key}")
                if choice == "keep":
                    continue
        if v is None:
            state["profile"].pop(key, None)
            state["sources"].pop(key, None)
        elif v != state["profile"].get(key):
            state["profile"][key] = v
            state["sources"][key] = kind or "Manual"
    if doc:
        require(
            any(doc["values"].get(k) is not None for k in DOCS[kind].split()),
            "Enter at least one identifying field",
        )
        v = doc["values"]
        if kind == "Income" and (
            body.get("auto_expiry") is True
            or ("auto_expiry" not in body and not v.get("expires"))
        ):
            v["expires"] = combined_expiry(v)
            if v["expires"] and doc.get("analysis"):
                doc["analysis"]["sources"]["expires"] = (
                    "Calculated from issue date (five years)"
                )
        if v.get("total") is not None and v.get("obtained") is not None:
            require(
                0 <= v["obtained"] <= v["total"] and v["total"] > 0,
                "Check obtained and maximum marks",
            )
        require(
            not v.get("expires") or not v.get("issued") or v["issued"] <= v["expires"],
            "Check certificate dates",
        )
        require(body.get("confirmed") is True, "Confirm the document before saving")
        doc["status"] = "Available"
    with database() as db:
        save(db, u, state, rev, "reviewed profile")


@router.put("/work/{aid}")
def workspace(aid: str, body: dict, rev: int, u=Depends(student)):
    state = read(u)
    with database() as db:
        row = db.execute("SELECT record FROM catalogue WHERE id=?", (aid,)).fetchone()
        require(row, "Unknown scholarship", 404)
        a = Award.model_validate_json(row[0])
        require(a.active)
        work = state["work"].setdefault(aid, {})
        if "answer" in body:
            key = body["answer"]
            answer = body.get("value")
            require(
                isinstance(key, str)
                and key in a.questions
                and (answer is None or isinstance(answer, bool)),
                "Choose Yes, No or Unsure",
            )
            prompt = a.questions[key]
            responses = work.setdefault("answers", {})
            if answer is None:
                responses.pop(prompt, None)
            else:
                responses[prompt] = answer
        if "saved" in body:
            work["saved"] = bool(body["saved"])
        if "report" in body:
            require(
                body["report"] in ("", "Applied externally", "Approved", "Rejected")
            )
            work["report"] = body["report"]
        if "draft" in body:
            draft = body["draft"]
            require(isinstance(draft, dict) and set(draft) <= {f.key for f in a.form})
            for f in a.form:
                if f.key in draft:
                    v = draft[f.key]
                    require(
                        isinstance(v, (str, int, float, bool)) and len(str(v)) <= 200
                    )
                    if f.source in MASK:
                        draft[f.key] = validated(f.source, v)
                    elif isinstance(v, str):
                        validated("name", v)
            work["draft"] = draft
            work["saved"] = True
        if not any(work.values()) and "draft" not in work:
            del state["work"][aid]
        save(db, u, state, rev, "updated workspace")


@router.post("/admin/{action}")
def catalogue(action: str, body: dict, u=Depends(current)):
    require(u["admin"], "Admin only", 403)
    require(action in ("review", "publish"))
    try:
        a = Award.model_validate(body["record"])
    except (ValidationError, KeyError) as e:
        raise HTTPException(
            400, "Check catalogue schema, dates, fields and rules"
        ) from e
    proof = cipher()
    record = a.model_dump_json().encode()
    if action == "review":
        return dict(record=a, proof=proof.encrypt(record).decode())
    try:
        checked = proof.decrypt(body.get("proof", "").encode(), ttl=600)
    except Exception:
        checked = None
    require(checked == record, "Review these changes before publishing")
    with database() as db:
        db.execute(
            "INSERT OR REPLACE INTO catalogue VALUES (?,?)", (a.id, record.decode())
        )
        audit(db, u["id"], "published catalogue")


@router.post("/reextract")
def reextract(body: dict, rev: int, u=Depends(student)):
    require(rev == u["rev"], "Refresh the workspace first", 409)
    kind = body.get("kind")
    require(isinstance(kind, str) and body.get("consent") is True)
    state = read(u)
    doc = state["docs"].get(kind)
    require(doc, "Document unavailable", 404)
    with database() as db:
        row = db.execute(
            "SELECT data FROM files WHERE owner=? AND kind=?", (u["id"], kind)
        ).fetchone()
        require(row, "Document unavailable", 404)
        audit(
            db,
            u["id"],
            (
                "re-extracted with local AI"
                if body.get("assist") is True
                else "re-extracted locally"
            ),
        )
    require(ocr_lock.acquire(False), "Processor busy", 429)
    try:
        values, analysis = extract(
            kind,
            cipher().decrypt(row[0]),
            doc["suffix"],
            body.get("assist") is True,
            retry=True,
        )
    finally:
        ocr_lock.release()
    # Staged results never alter existing verified fields.
    return dict(values=values, analysis=analysis)
