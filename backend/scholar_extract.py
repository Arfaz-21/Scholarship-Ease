import io
import re
from datetime import datetime
from pathlib import Path

import pymupdf
from PIL import Image, ImageOps

from scholar_ai import MODEL, local_model
from scholar_layout import locate, pdf_rows, scan_rows
from scholar_rules import DOCS, clean, combined_expiry, doc_keys

LABELS = {
    "name": "student name|applicant name|full name|name",
    "dob": "date of birth|dob",
    "identity": "aadhaar(?: number)?|identity|uid",
    "parent": "parent name|father name|mother name",
    "income": "annual (?:family )?income|income",
    "certificate": "certificate (?:number|no\\.?)",
    "authority": "issuing authority|authority",
    "issued": "issue date|issued on",
    "expires": "expiry date|valid until|expires",
    "holder": "account holder(?: name)?|holder",
    "bank": "bank(?: name)?",
    "branch": "branch(?: name)?",
    "account": "account (?:number|no\\.?)|a/c no",
    "ifsc": "ifsc(?: code)?",
    "registration": "registration (?:number|no\\.?)|roll number",
    "institution": "institution(?: name)?|college(?: name)?|school",
    "board": "board|university",
    "exam_year": "exam(?:ination)? year|year",
    "total": "total marks|maximum marks",
    "obtained": "obtained marks|marks obtained",
    "category": "category|caste",
}


def pages(data, suffix):
    if suffix == "pdf":
        if not data.startswith(b"%PDF-"):
            raise ValueError()
        with pymupdf.open(stream=data, filetype="pdf") as pdf:
            if pdf.needs_pass or not 1 <= len(pdf) <= 4:
                raise ValueError()
            for page in pdf:
                scale = min(2, 2400 / max(page.rect.width, page.rect.height))
                pix = page.get_pixmap(
                    matrix=pymupdf.Matrix(scale, scale), colorspace=pymupdf.csGRAY
                )
                yield Image.frombytes("L", (pix.width, pix.height), pix.samples)
    else:
        with Image.open(
            io.BytesIO(data), formats=["PNG" if suffix == "png" else "JPEG"]
        ) as im:
            if im.width * im.height > 16000000 or getattr(im, "n_frames", 1) != 1:
                raise ValueError()
            im.thumbnail((2400, 2400))
            yield ImageOps.exif_transpose(im).convert("L")


TESSDATA = Path.home() / ".scholarease" / "tessdata"

# Strong document headings take priority over ambiguous references in body text.
HEADINGS = {
    "Bank passbook": r"pass\s*book|\bifsc\b",
    "Income": r"income certificate|annual family income|ಆದಾಯ ಪ್ರಮಾಣ",
    "Category": r"caste certificate|category certificate|ಜಾತಿ ಪ್ರಮಾಣ",
    "SSLC": r"\bs\.?s\.?l\.?c\b|secondary school leaving",
    "PUC or diploma": r"\bp\.?u\.?c\b|pre[- ]university|diploma examination",
    "Bonafide": r"bona\s*fide certificate",
    "Admission receipt": r"admission receipt",
    "Fee receipt": r"fee[s]? receipt",
    "Identity": r"unique identification authority|aadhaar card|ಆಧಾರ್",
}
LABELS.update(
    {
        "name": r"student(?:'s)? name|name of (?:the )?(?:student|applicant|candidate)|candidate(?:'s)? name|applicant(?:'s)? name|full name|name|ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರು|ಹೆಸರು",
        "income": r"(?:total )?annual (?:family )?income(?: from all sources)?|family income|income|ವಾರ್ಷಿಕ ಆದಾಯ",
        "dob": r"date of birth|d\.?o\.?b\.?|ಜನ್ಮ ದಿನಾಂಕ",
        "registration": r"reg(?:istration|ister)?\.? (?:number|no\.?)|roll (?:number|no\.?)",
        "percentage": r"(?:aggregate |overall )?percentage(?: of marks)?",
        "bank": r"name of (?:the )?bank|bank(?: name)?",
        "holder": r"(?:name of (?:the )?)?account holder(?: name)?|holder",
        "account": r"(?:account|a/c|acct\.?)\s*(?:number|no\.?)",
        "address": r"address|ವಿಳಾಸ",
        "gender": r"gender|sex|ಲಿಂಗ",
        "category": r"caste|category|ಜಾತಿ",
    }
)


HEADINGS.update(
    {
        "Passport": r"\bpassport\b",
        "EWS": r"economically weaker section",
        "Non-creamy layer": r"non[- ]creamy layer",
    }
)
LABELS.update(
    {
        "pin": r"pin(?: ?code)?|postal code",
        "certificate": r"(?:certificate|rd|acknowledgement) (?:number|no\.?)",
        "parent": r"(?:father|mother|guardian|parent)(?:'s)? name|name of (?:the )?(?:parent|father|mother)",
        "authority": r"issuing authority|authority|issued by",
        "issued": r"issue date|date of issue|issued on",
        "expires": r"expiry date|date of expiry|valid (?:until|upto|up to|through|till)|expires",
        "registration": LABELS["registration"] + r"|usn|student id|admission no\.?",
        "institution": LABELS["institution"]
        + r"|school name|name of (?:the )?(?:institution|college|school)",
        "branch_name": r"branch(?: name)?|speciali[sz]ation",
        "stream": r"stream|speciali[sz]ation|combination",
        "academic_year": r"academic year|session",
        "receipt": r"receipt (?:number|no\.?)",
        "amount_paid": r"(?:amount|fees?) paid|fee amount",
        "payment_date": r"payment date|date of payment",
        "payment_status": r"payment status",
        "total": r"maximum marks|max\.? marks|total marks",
        "obtained": r"marks (?:obtained|secured)|obtained marks|aggregate marks",
    }
)


LABELS["institution"] = (
    r"(?:school|college|institution|university) name|name of (?:the )?(?:institution|college|school)|institution|school|college"
)


for field, aliases in {
    "parent": "ತಂದೆಯ ಹೆಸರು|ತಾಯಿಯ ಹೆಸರು",
    "issued": "ನೀಡಿದ ದಿನಾಂಕ",
    "expires": "ಮಾನ್ಯತೆಯ ಕೊನೆಯ ದಿನಾಂಕ",
    "total": "ಗರಿಷ್ಠ ಅಂಕಗಳು",
    "obtained": "ಪಡೆದ ಅಂಕಗಳು",
    "bank": "ಬ್ಯಾಂಕಿನ ಹೆಸರು",
    "branch": "ಶಾಖೆಯ ಹೆಸರು",
    "pin": "ಪಿನ್ ಕೋಡ್",
}.items():
    LABELS[field] += "|" + aliases


def normalize(key, raw):
    value = str(raw).strip(" \t:|")
    if key == "category":
        # Only normalize Roman numeral category codes with an A/B suffix.
        code = re.fullmatch(r"([Il]{2,3})\s*[-–]\s*([AB])", value, re.I)
        if code:
            value = "I" * len(code[1]) + "-" + code[2].upper()
    if key in (
        "income",
        "percentage",
        "cgpa",
        "obtained",
        "total",
        "amount_paid",
        "sgpa",
    ):
        value = re.sub(r"(?i)^(?:rs\.?|inr|₹)\s*|%$|/-$", "", value).strip()
        if "," in value:
            if not re.fullmatch(
                r"\d{1,3}(?:,\d{2})*,\d{3}(?:\.\d{1,2})?|\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?",
                value,
            ):
                return None
            value = value.replace(",", "")
    if key in ("dob", "issued", "expires", "payment_date"):
        for fmt in ("%d/%m/%Y", "%d-%m-%Y", "%d.%m.%Y", "%d %b %Y", "%d %B %Y"):
            try:
                value = datetime.strptime(value, fmt).date().isoformat()
                break
            except ValueError:
                pass
    try:
        return clean(key, value)
    except ValueError:
        return None


COMBINED = re.compile(
    r"\b(?:income\s*(?:and|&|cum|/|-)\s*(?:caste|category)|caste\s*(?:and|&|cum|/|-)\s*income)\s+certificate\b|ಜಾತಿ ಮತ್ತು ಆದಾಯ ಪ್ರಮಾಣ",
    re.I,
)


def heading_matches(text):
    if COMBINED.search(text[:1400]):
        return ["Income"]
    return [k for k, p in HEADINGS.items() if re.search(p, text[:1400], re.I)]


def parse(kind, text):
    original_text = text
    keys = doc_keys(kind)
    if kind == "Bank passbook":
        text = re.sub(r"(?im)^[ \t]*bank[ \t]+pass\s*book[ \t]*$", "", text)
    labels = "|".join(LABELS.get(k, k) for k in keys)
    # Protect compound labels before splitting adjacent key-value columns.
    marker = re.compile(r"(?i)(?<!\w)(?:" + labels + r")[ \t]*[:=]")
    text = marker.sub(lambda m: "\n" + m.group(), text)
    # Split adjacent labelled columns, preserving spaces inside names and addresses.
    text = re.sub(
        r"(?i)(?:[ \t]{2,}|\|[ \t]*)(?=(?:" + labels + r")\s*[:=])", "\n", text
    )
    result = {}
    for key in keys:
        pattern = (
            r"(?im)^[ \t]*(?:"
            + LABELS.get(key, key)
            + r")[ \t]*(?:[:=-][ \t]*\n?[ \t]*|[ \t]+)([^\r\n|]+)"
        )
        candidates = {normalize(key, v) for v in re.findall(pattern, text)}
        candidates.discard(None)
        if key in ("name", "parent", "holder"):
            candidates = {
                v
                for v in candidates
                if not re.search(r"[:=0-9]|^(?:of |number|no\.)", v, re.I)
            }
        if key == "certificate":
            candidates = {
                v
                for v in candidates
                if re.fullmatch(r"(?=.*\d)[a-zA-Z0-9./_-]{3,50}", v)
            }
        result[key] = next(iter(candidates)) if len(candidates) == 1 else None
    if kind == "Identity":
        if not result["gender"]:
            matches = set(re.findall(r"(?im)^\s*(male|female|transgender)\s*$", text))
            if len(matches) == 1:
                result["gender"] = matches.pop()
        if not result["pin"]:
            pins = set(re.findall(r"(?im)(?:^|[ ,:-])([1-9]\d{5})[ \t]*$", text))
            if len(pins) == 1:
                result["pin"] = pins.pop()
    if kind == "Income" and not result["income"]:
        amounts = re.findall(
            r"(?i)annual (?:family )?income(?: from all sources)?\s+(?:is|of)\s*(?:rs\.?|inr|\u20b9)?\s*([\d,]+(?:\.\d{1,2})?)",
            text,
        )
        if len(set(amounts)) == 1:
            result["income"] = normalize("income", amounts[0])
    if kind == "Identity" and not result["identity"]:
        ids = re.findall(r"(?<!\d)(?:[xX0-9]{4}[ -]?){2}\d{4}(?!\d)", text)
        if len(ids) == 1:
            result["identity"] = normalize("identity", ids[0])
    if kind == "Bank passbook" and not result["ifsc"]:
        codes = set(re.findall(r"\b[A-Z]{4}0[A-Z0-9]{6}\b", text.upper()))
        if len(codes) == 1:
            result["ifsc"] = codes.pop()
    if "certificate" in keys:
        numbers = {
            normalize("certificate", match.group())
            for match in re.finditer(
                r"(?<!\w)RD[ -]?[0-9](?:[ -]?[0-9]){9,16}(?!\w|[ -]?[0-9])",
                original_text,
                re.I,
            )
        }
        if numbers:
            result["certificate"] = numbers.pop() if len(numbers) == 1 else None
    if kind in ("Income", "Category"):
        explicit = re.findall(
            r"(?im)^\s*(?:category|ವರ್ಗ)\s*[:=-]\s*([^|\r\n]+)", original_text
        )
        if not explicit:
            explicit = re.findall(
                r"(?i)\bcategory\s*[:=-]?\s*(II[IA]?[- ]?[AB]|[23][- ]?[AB]|I|SC|ST|OBC)\b",
                original_text,
            )
        categories = {normalize("category", v.strip().rstrip(".")) for v in explicit}
        if categories:
            result["category"] = categories.pop() if len(categories) == 1 else None
    if kind == "Income":
        if not result["parent"]:
            m = re.search(r"(?im)^father\s*:\s*([^\r\n|]+)", original_text)
            if m:
                result["parent"] = normalize("parent", m[1])
        if not result["income"]:
            m = re.search(
                r"(?i)annual family income from all sources is\s*(?:Rs\.?|₹|INR)?\s*([\d,]+)",
                original_text,
            )
            if m:
                result["income"] = normalize("income", m[1])
    return result


def detect(text, assist):
    matches = heading_matches(text)
    if len(matches) == 1:
        return matches[0]
    if assist and text.strip() and not matches:
        excerpt = re.sub(r"(?<!\d)(?:\d[ -]?){9,19}\d(?!\d)", "[masked]", text)[:2000]
        answer = local_model(excerpt, "Unknown", [])
        suggestion = answer.get("kind") if answer else None
        if isinstance(suggestion, str) and suggestion in DOCS and suggestion != "Other":
            return suggestion
    return None


def interpret(kind, text, assist):
    headings = heading_matches(text)
    detected = headings[0] if len(headings) == 1 else None
    values = parse(kind, text)
    sources = {k: "Document text" for k, v in values.items() if v is not None}
    status = "Off"
    if assist and text.strip():
        # Exclude full identity and account numbers before inference.
        excerpt = re.sub(r"(?<!\d)(?:\d[ -]?){9,19}\d(?!\d)", "[masked]", text)[:3600]
        keys = [
            k
            for k, v in values.items()
            if v is None and k not in ("identity", "account")
        ]
        model = local_model(excerpt, kind, keys)
        status = (
            "Unavailable - used text extraction"
            if model is None
            else "Ollama / " + MODEL
        )
        if model and model["kind"] not in (kind, "Unknown"):
            detected = model["kind"]
            status = "Document type mismatch - used text extraction"
        elif model:
            suggested = model.get("kind")
            if (
                not detected
                and isinstance(suggested, str)
                and suggested in DOCS
                and suggested != "Other"
            ):
                detected = suggested
            for k in keys:
                raw = model.get(k)
                if (
                    not isinstance(raw, str)
                    or not 1 <= len(raw.strip()) <= 200
                    or values[k] is not None
                ):
                    continue
                raw = raw.strip()
                if (
                    raw.lower() in ("unknown", "null", "none", "n/a", "[masked]")
                    or "[masked]" in raw
                ):
                    continue
                if not re.search(
                    r"(?<!\w)" + re.escape(raw) + r"(?!\w)", excerpt, re.I
                ):
                    continue
                if k in (
                    "income",
                    "percentage",
                    "total",
                    "obtained",
                    "cgpa",
                    "exam_year",
                ):
                    # Require numeric evidence with a relevant label on the same line.
                    if not any(
                        raw in line and re.search(LABELS.get(k, k), line, re.I)
                        for line in excerpt.splitlines()
                    ):
                        continue
                if k in ("registration", "certificate"):
                    # A real phrase can still be assigned to the wrong field.
                    if not re.fullmatch(r"(?=.*[0-9])[A-Za-z0-9./_-]{3,50}", raw):
                        continue
                    label = (
                        r"certificate|cert\.?\s*(no|id)|acknowledgement"
                        if k == "certificate"
                        else r"roll|regist|reg\.?\s*(no|id)|enrol"
                    )
                    if not any(
                        raw in line and re.search(label, line, re.I)
                        for line in excerpt.splitlines()
                    ):
                        continue
                if k in ("issued", "expires", "dob") and not any(
                    raw in line and re.search(LABELS[k], line, re.I)
                    for line in excerpt.splitlines()
                ):
                    continue
                v = normalize(k, raw)
                if v is not None:
                    values[k] = v
                    sources[k] = "Ollama suggestion"
    if not text.strip():
        status = "No readable text - try a clearer scan"
    return values, dict(
        detected=detected, engine=status, sources=sources, ai_consent=assist
    )


def extract(kind, data, suffix, assist=False, retry=False):
    native = pdf_rows(data) if suffix == "pdf" and data.startswith(b"%PDF-") else []
    bilingual = all(
        (TESSDATA / f"{lang}.traineddata").exists() for lang in ("kan", "eng")
    )
    langs = (
        ["--tessdata-dir", str(TESSDATA), "-l", "eng+kan"]
        if bilingual
        else ["-l", "eng"]
    )
    methods = set()
    lines = []
    for index, page in enumerate(pages(data, suffix)):
        original = native[index] if native else []

        def score(batch):
            text = "\n".join(row["text"] for row in batch)
            k = kind if kind in DOCS else detect(text, False)
            return sum(v is not None for v in parse(k, text).values()) if k else 0

        if original and not retry and score(original) >= 2:
            methods.add("PDF text")
            lines.extend(original)
            continue
        if max(page.size) < 1200:
            page = page.resize(
                (page.width * 2, page.height * 2), Image.Resampling.LANCZOS
            )
        page = ImageOps.autocontrast(page)
        scan = scan_rows(page, index, langs, scorer=score)
        batches = [original, scan]
        # Mixed scripts sometimes turn an IFSC letter into a Kannada numeral.
        # Re-read the image with English only. Never guess financial identifiers.
        if bilingual and (
            kind == "Bank passbook"
            or (
                kind == "Auto"
                and detect("\n".join(row["text"] for row in scan), False)
                == "Bank passbook"
            )
        ):
            batches.append(scan_rows(page, index, ["-l", "eng"], scorer=score))
        incomplete_bank = (
            kind == "Bank passbook"
            or detect("\n".join(row["text"] for row in scan), False) == "Bank passbook"
        ) and max(map(score, batches)) < 5
        if retry or score(scan) < 2 or incomplete_bank:
            batches.append(
                scan_rows(
                    page,
                    index,
                    langs if bilingual else ["-l", "eng"],
                    True,
                    scorer=score,
                )
            )
        # Re-read small, incomplete passbooks at higher resolution. Row
        # coordinates are fractional, so preview highlights remain aligned.
        if incomplete_bank and max(page.size) <= 1800 and max(map(score, batches)) < 5:
            enlarged = page.resize(
                (page.width * 2, page.height * 2), Image.Resampling.LANCZOS
            )
            batches.append(scan_rows(enlarged, index, ["-l", "eng"], scorer=score))
        chosen = max(batches, key=lambda b: (score(b), bool(b), len(b)))
        methods.add("PDF text" if chosen is original and original else "Tesseract OCR")
        lines.extend(chosen)
    text = "\n".join(r["text"] for r in lines)[:48000]
    auto = kind == "Auto"
    if auto:
        kind = detect(text, assist)
        if not kind:
            return {}, {"detected": None}
    values, analysis = interpret(kind, text, assist)
    analysis["method"] = " + ".join(sorted(methods))
    if kind == "Income" and not values.get("expires"):
        expiry = combined_expiry(values)
        if expiry:
            values["expires"] = expiry
            analysis["sources"]["expires"] = "Calculated from issue date (five years)"
    if auto:
        analysis["detected"] = kind
    locate(values, analysis, lines[:700], lambda line: parse(kind, line))
    return values, analysis
