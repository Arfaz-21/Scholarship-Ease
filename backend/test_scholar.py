import io
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import patch
from PIL import Image, ImageDraw, ImageFont
from fastapi.testclient import TestClient
from main import app
import scholar_api as api
from scholar_rules import demos, evaluate, Rule
from scholar_extract import parse


class ScholarTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.enterContext(patch.multiple(api, ROOT=Path(temp.name), LOCAL=True))
        self.c = self.enterContext(TestClient(app))
        self.base = "/api/v1/ease"
        self.assertEqual(self.c.get(self.base + "/snapshot").status_code, 401)
        self.login("fictional1")

    def login(self, name, register=True):
        r = self.c.post(
            self.base + ("/register" if register else "/login"),
            json={"username": name, "password": "demo-passphrase-123"},
        )
        self.c.headers["Authorization"] = "Bearer " + r.json()["token"]

    def snapshot(self):
        return self.c.get(self.base + "/snapshot").json()

    def put(self, url, body):
        return self.c.put(
            self.base + url, params={"rev": self.snapshot()["rev"]}, json=body
        )

    def upload(self, content, consent=True):
        return self.c.post(
            self.base + "/documents",
            data=dict(
                kind="Previous year", consent=consent, rev=self.snapshot()["rev"]
            ),
            files={"file": ("fiction.png", content, "image/png")},
        )

    def test_journey(self):
        im = Image.new("RGB", (1000, 250), "white")
        ImageDraw.Draw(im).text(
            (30, 30),
            "Name: Mira Example\nPercentage: 85",
            font=ImageFont.load_default(size=45),
            fill="black",
        )
        buf = io.BytesIO()
        im.save(buf, "PNG")
        self.assertEqual(self.upload(buf.getvalue(), False).status_code, 400)
        self.assertEqual(self.upload(b"broken").status_code, 400)
        self.assertTrue(
            self.put(
                "/profile",
                {
                    "values": {
                        "name": "Mira Sample",
                        "dob": "2004-08-01",
                        "institution": "Sample College",
                    }
                },
            ).is_success
        )
        self.assertEqual(self.upload(buf.getvalue()).status_code, 200)
        self.assertEqual(self.upload(buf.getvalue()).status_code, 409)
        url = self.base + "/preview?kind=Previous%20year"
        self.assertEqual(self.c.get(url).status_code, 200)
        values = self.snapshot()["docs"]["Previous year"]["values"]
        self.assertEqual(values["percentage"], 85)
        values.update(name="Mira Example", percentage=85)
        body = {"values": values, "kind": "Previous year", "confirmed": True}
        self.assertEqual(self.put("/profile", body).status_code, 400)
        body["choices"] = {"name": "keep"}
        self.assertEqual(self.put("/profile", body).status_code, 200)
        self.assertEqual(self.snapshot()["profile"]["name"], "Mira Sample")
        self.assertFalse(self.snapshot()["awards"][2]["ready"])
        self.assertEqual(
            self.put("/work/demo-2", {"draft": {"reviewed": True}}).status_code, 200
        )
        self.assertTrue(self.snapshot()["awards"][2]["ready"])
        self.login("fictional2")
        self.assertEqual(self.c.get(url).status_code, 404)
        self.assertFalse(self.snapshot()["docs"])
        self.login("fictional1", False)
        self.assertTrue(self.snapshot()["awards"][2]["work"]["saved"])
        self.assertEqual(
            self.c.delete(
                self.base + "/documents",
                params={"kind": "Previous year", "rev": self.snapshot()["rev"]},
            ).status_code,
            200,
        )
        self.assertNotIn("percentage", self.snapshot()["profile"])
        self.assertEqual(self.c.delete(self.base + "/account").status_code, 200)
        self.assertEqual(self.c.get(self.base + "/snapshot").status_code, 401)

    def test_admin(self):
        path = self.base + "/admin/"
        self.assertEqual(self.c.post(path + "review", json={}).status_code, 403)
        with api.database() as db:
            db.execute("UPDATE accounts SET admin=1")
        self.assertEqual(
            self.c.get(self.base + "/preview?kind=Identity").status_code, 403
        )
        record = self.snapshot()["awards"][0]
        body = {"record": record}
        self.assertEqual(self.c.post(path + "publish", json=body).status_code, 400)
        result = self.c.post(path + "review", json=body).json()
        self.assertEqual(self.c.post(path + "publish", json=result).status_code, 200)
        result["record"]["amount"] = 5
        self.assertEqual(self.c.post(path + "publish", json=result).status_code, 400)

    def test_rules(self):
        a = list(demos())[0]
        s = dict(profile={}, docs={}, work={})
        today = date.today()
        self.assertEqual(evaluate(a, s, today)["eligibility"], "Eligibility Uncertain")
        s["profile"].update(
            income=250000, percentage=60, state="karnataka", category="General"
        )
        self.assertEqual(evaluate(a, s, today)["eligibility"], "Potentially Eligible")
        self.assertEqual(evaluate(a, s, today)["missing"], 2)
        s["profile"]["income"] = 250001
        self.assertEqual(evaluate(a, s, today)["eligibility"], "Not Eligible")
        self.assertEqual(
            evaluate(a, s, a.deadline + timedelta(days=1))["eligibility"],
            "Applications Closed",
        )
        a.documents = []
        self.assertEqual(evaluate(a, s, today)["readiness"], 100)
        self.assertFalse(evaluate(a, s, today)["ready"])
        self.assertEqual(
            parse("Identity", "Aadhaar: 0000 0000 1234")["identity"], "****1234"
        )
        self.assertIsNone(parse("Income", "unreadable")["income"])
        self.assertEqual(parse("Income", "Annual income: Rs. 25,000")["income"], 25000)

    def test_nsp(self):
        def current(aid):
            return next(a for a in self.snapshot()["awards"] if a["id"] == aid)

        aid = "csss-2026-fresh"
        self.assertEqual(
            len(
                self.c.get(self.base + "/snapshot?include_demo=false").json()["awards"]
            ),
            14,
        )
        self.assertTrue(
            self.put(
                "/profile", {"values": {"income": 450000, "percentage": 98, "year": 1}}
            ).is_success
        )
        for key in current(aid)["questions"]:
            self.assertTrue(
                self.put("/work/" + aid, {"answer": key, "value": True}).is_success
            )
        from national_awards import national_awards

        fresh, renewal, degree, diploma = list(national_awards())
        state = {
            "profile": self.snapshot()["profile"],
            "docs": {},
            "work": {aid: current(aid)["work"]},
        }

        def result(a=fresh, day=fresh.deadline):
            return evaluate(a, state, day)["eligibility"]

        self.assertEqual(result(), "Potentially Eligible")
        self.assertEqual(
            result(day=fresh.deadline + timedelta(days=1)), "Applications Closed"
        )
        self.assertEqual(result(renewal), "Eligibility Uncertain")
        state["profile"]["income"] = 450001
        self.assertEqual(result(), "Not Eligible")
        state["profile"]["income"] = 450000
        state["work"][aid]["answers"].pop(fresh.questions["board_merit"])
        self.assertEqual(result(), "Eligibility Uncertain")
        state["profile"].update(income=800000, year=2, gender="Female")
        state["work"][degree.id] = {
            "answers": dict.fromkeys(degree.questions.values(), True)
        }
        self.assertEqual(result(degree), "Potentially Eligible")
        self.assertEqual(result(diploma), "Eligibility Uncertain")
        state["profile"]["income"] = 800001
        self.assertEqual(result(degree), "Not Eligible")
        state["profile"].update(income=800000, gender="Male")
        self.assertEqual(result(degree), "Not Eligible")

    def test_extraction_guardrails(self):
        from scholar_extract import interpret

        text = "INCOME CERTIFICATE\nStudent Name: Mira Test\nParent Name: Anita Test\nAnnual Income: Rs. 2,50,000\nIssued by Example Office"
        with patch(
            "scholar_extract.local_model",
            return_value={
                "kind": "Income",
                "authority": "Example Office",
                "income": "900000",
                "certificate": "Example Office",
                "name": "Other",
            },
        ) as model:
            v, info = interpret("Income", text, True)
            self.assertEqual(v["income"], 250000)
            self.assertEqual(v["name"], "Mira Test")
            self.assertEqual(v["parent"], "Anita Test")
            self.assertEqual(v["authority"], "Example Office")
            self.assertIsNone(v["certificate"])
            self.assertEqual(info["detected"], "Income")
            interpret("Income", text, False)
            model.assert_called_once()
        with patch("scholar_extract.local_model", return_value=None):
            v, info = interpret("Income", text, True)
            self.assertEqual(v["income"], 250000)
            self.assertIn("Unavailable", info["engine"])

    def test_auto_document(self):
        import pymupdf

        with pymupdf.open() as doc:
            page = doc.new_page()
            page.insert_text(
                (54, 60),
                "INCOME CERTIFICATE\nName: Mira Example\nAnnual income: Rs. 1,50,000\nCertificate number: SAMPLE-20\nIssue date: 01/02/2026",
            )
            content = doc.tobytes()

        def send(blob):
            return self.c.post(
                self.base + "/documents",
                data={"kind": "Auto", "consent": True, "rev": self.snapshot()["rev"]},
                files={"file": ("sample.pdf", blob, "application/pdf")},
            )

        self.assertEqual(send(content).json(), {"kind": "Income"})
        self.assertEqual(self.snapshot()["docs"]["Income"]["values"]["income"], 150000)
        self.assertEqual(send(content + b"\n").status_code, 409)
        self.assertNotIn("income", self.snapshot()["profile"])

    def test_document_schemas(self):
        from scholar_rules import validity, doc_keys

        for k in (
            "Identity",
            "Bank passbook",
            "SSLC",
            "PUC or diploma",
            "Previous year",
            "Admission receipt",
            "Fee receipt",
        ):
            self.assertNotIn("expires", doc_keys(k))
            self.assertEqual(
                validity(k, {"expires": "2001-01-01"}, date.today()),
                "No expiry applicable",
            )
        self.assertNotIn("certificate", doc_keys("Identity"))
        for k in ("Income", "Category", "EWS", "Passport", "Bonafide"):
            for n, status in [
                (-1, "Expired"),
                (0, "Expiring soon"),
                (30, "Expiring soon"),
                (31, "Valid"),
            ]:
                self.assertEqual(
                    validity(
                        k,
                        {"expires": (date.today() + timedelta(days=n)).isoformat()},
                        date.today(),
                    ),
                    status,
                )
            self.assertEqual(validity(k, {}, date.today()), "Validity unconfirmed")

    def test_separate_academic_records(self):
        import pymupdf

        for k, pct in [("SSLC", 91), ("PUC or diploma", 82), ("Previous year", 73)]:
            with pymupdf.open() as doc:
                doc.new_page().insert_text(
                    (50, 55),
                    f"Student Name: Mira Test\nSchool Name: Sample Campus\nPercentage: {pct}%\nMaximum Marks: 100\nMarks Obtained: {pct}",
                )
                blob = doc.tobytes()
            r = self.c.post(
                self.base + "/documents",
                data=dict(kind=k, consent=True, rev=self.snapshot()["rev"]),
                files={"file": ("demo.pdf", blob, "application/pdf")},
            )
            self.assertTrue(r.is_success, r.text)
            record = self.snapshot()["docs"][k]
            self.assertEqual(record["values"]["institution"], "Sample Campus")
            self.assertEqual(record["analysis"]["evidence"]["percentage"]["page"], 0)
            self.assertTrue(
                self.put(
                    "/profile",
                    {"kind": k, "values": record["values"], "confirmed": True},
                ).is_success
            )
        profile = self.snapshot()["profile"]
        self.assertEqual(
            [
                profile[key]
                for key in ("sslc_percentage", "puc_percentage", "percentage")
            ],
            [91, 82, 73],
        )
        a = list(demos())[2]
        a.rules = [Rule(field="puc_percentage", op="min", values=["85"])]
        self.assertEqual(
            evaluate(a, self.snapshot(), date.today())["eligibility"], "Not Eligible"
        )
        a.rules = [Rule(field="sslc_percentage", op="min", values=["85"])]
        self.assertEqual(
            evaluate(a, self.snapshot(), date.today())["eligibility"],
            "Potentially Eligible",
        )

    def test_identity_and_bank(self):
        self.assertEqual(
            parse("Identity", "DOB: 15/04/2005\nGender: Female\nPIN: 560001")["dob"],
            "2005-04-15",
        )
        bank = parse(
            "Bank passbook",
            "Bank name: Example Bank\nAccount holder name: Mira Sample\nAccount number: 000000001234\nIFSC: TEST0123456",
        )
        self.assertEqual(
            parse("PUC or diploma", "Stream: Science")["stream"], "Science"
        )
        self.assertEqual(
            parse("Bank passbook", "BANK PASSBOOK\nBank Name: Example Bank")["bank"],
            "Example Bank",
        )
        self.assertEqual(bank["holder"], "Mira Sample")
        self.assertEqual(bank["account"], "****1234")
        self.assertEqual(bank["ifsc"], "TEST0123456")
        self.assertIsNone(
            parse("Income", "Annual income: 45000\nAnnual income: 54000")["income"]
        )
