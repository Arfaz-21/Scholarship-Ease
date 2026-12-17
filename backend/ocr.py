import io
import re
from pathlib import Path
import json
import urllib.request
import urllib.error

import pytesseract
from PIL import Image, ImageEnhance, ImageOps

AADHAAR_RE = re.compile(r"\b(\d{4})[\s-]?(\d{4})[\s-]?(\d{4})\b")
DATE_RE = re.compile(r"\b(\d{2}[/-]\d{2}[/-]\d{4}|\d{4}[/-]\d{2}[/-]\d{2})\b")
IFSC_RE = re.compile(r"\b([A-Z]{4}0[A-Z0-9]{6})\b")


class OCRProcessor:
    """Process documents using Tesseract OCR + Local Ollama (qwen2.5:1.5b) + Regex Fallback."""

    def __init__(self):
        self.lang = self._detect_lang()
        self.ollama_url = "http://localhost:11434/api/generate"

    def _detect_lang(self):
        try:
            langs = pytesseract.get_languages(config="")
        except Exception:
            return "eng"
        return "eng+kan" if "kan" in langs else "eng"

    def _ocr_image(self, image: Image.Image) -> str:
        img = ImageOps.grayscale(image)
        if max(img.size) < 2000:
            scale = 2000 / max(img.size)
            img = img.resize((int(img.width * scale), int(img.height * scale)))
        img = ImageEnhance.Contrast(img).enhance(1.5)
        return pytesseract.image_to_string(img, lang=self.lang)

    def extract_text(self, file_path) -> str:
        path = Path(file_path)
        if path.suffix.lower() == ".pdf":
            return self._extract_text_from_pdf(path)
        try:
            with Image.open(path) as image:
                return self._ocr_image(image)
        except Exception as e:
            print(f"Error extracting text from image: {e}")
            return ""

    def _extract_text_from_pdf(self, path: Path) -> str:
        try:
            import pymupdf
        except ImportError:
            try:
                import fitz as pymupdf
            except ImportError:
                return ""

        text_parts = []
        try:
            with pymupdf.open(path) as doc:
                for page in doc:
                    page_text = page.get_text().strip()
                    if len(page_text) > 40:
                        text_parts.append(page_text)
                        continue
                    pix = page.get_pixmap(dpi=300)
                    img = Image.open(io.BytesIO(pix.tobytes("png")))
                    text_parts.append(self._ocr_image(img))
        except Exception as e:
            print(f"Error extracting text from PDF: {e}")
        return "\n".join(text_parts)

    def _parse_with_ollama(self, text: str, document_type: str) -> dict | None:
        """Query local Ollama (qwen2.5:1.5b) for precise JSON extraction."""
        prompt = (
            f"You are an AI data extractor for Indian government documents. "
            f"Extract key fields from this {document_type or 'document'} text. "
            f"Return ONLY valid JSON with these exact keys: "
            f"\"name\" (string), \"aadhaar_last4\" (string, last 4 digits only), "
            f"\"income\" (number, annual family income in INR or 0 if none), "
            f"\"percentage\" (number, academic percentage or 0.0 if none), "
            f"\"category\" (string e.g. SC, ST, OBC, General, or ''), "
            f"\"bank_name\" (string or ''), \"ifsc\" (string or '').\n\n"
            f"Document Text:\n{text[:3000]}"
        )
        req_data = {
            "model": "qwen2.5:1.5b",
            "prompt": prompt,
            "format": "json",
            "stream": False
        }
        try:
            req = urllib.request.Request(
                self.ollama_url,
                data=json.dumps(req_data).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=8) as response:
                result = json.loads(response.read().decode("utf-8"))
                parsed = json.loads(result.get("response", "{}"))
                return parsed
        except Exception as e:
            print(f"Ollama local extraction note: {e}")
            return None

    def extract_structured_data(self, text: str, document_type: str = "") -> dict:
        doc_type = (document_type or "").lower().strip()

        # Route to document-type specific parser
        if "aadhaar" in doc_type:
            return self._parse_aadhaar(text)
        elif "income" in doc_type:
            return self._parse_income_certificate(text)
        elif any(k in doc_type for k in ("mark", "sslc", "puc")):
            return self._parse_marks_card(text)
        elif "caste" in doc_type:
            return self._parse_caste_certificate(text)
        elif any(k in doc_type for k in ("bank", "passbook", "sbi")):
            return self._parse_bank_passbook(text)

        # Fallback: Generic document
        return self._parse_generic(text)

    # ==================== DOCUMENT-TYPE SPECIFIC PARSERS ====================

    def _parse_aadhaar(self, text: str) -> dict:
        """Parse Aadhaar card - fixed template layout."""
        data = {
            "document_type": "aadhaar",
            "name": "",
            "aadhaar_last4": "",
            "income": 0,
            "percentage": 0.0,
            "category": "",
            "bank_name": "",
            "ifsc": "",
            "confidence": 0.5,
            "extraction_source": "template-aadhaar"
        }

        # Aadhaar number (masked)
        aadhaar_match = AADHAAR_RE.search(text)
        if aadhaar_match:
            data["aadhaar_last4"] = "".join(aadhaar_match.groups())[-4:]

        # NAME: In Aadhaar, name is typically the line ABOVE the DOB/YOB line
        lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
        name = ""
        for idx, ln in enumerate(lines):
            if re.search(r"(?:dob|date\s*of\s*birth|year\s*of\s*birth|yob)", ln, re.IGNORECASE) and idx > 0:
                prev = lines[idx - 1].strip()
                if re.match(r"^[A-Za-z][A-Za-z\s.]{2,45}$", prev) and "government" not in prev.lower() and "india" not in prev.lower():
                    data["name"] = prev
                    break

        # Fallback: explicit "Name:" label
        if not data["name"]:
            name_match = re.search(r"(?:name)\s*[:.\-]?\s*([A-Za-z][A-Za-z\s.]{1,45})", text, re.IGNORECASE)
            if name_match:
                candidate = name_match.group(1).split("\n")[0].strip(" .:-")
                if candidate and not any(w in candidate.lower() for w in ("government", "karnataka", "india", "certificate")):
                    data["name"] = candidate

        return self._finalize_data(data, 0.85)

    def _parse_income_certificate(self, text: str) -> dict:
        """Parse Income Certificate - standardized format."""
        data = {
            "document_type": "income_certificate",
            "name": "",
            "aadhaar_last4": "",
            "income": 0,
            "percentage": 0.0,
            "category": "",
            "bank_name": "",
            "ifsc": "",
            "confidence": 0.5,
        }

        # Extract Income - multiple strategies
        income = self._extract_income(text)
        if income > 0:
            data["income"] = income

        # Name - look for "Name" label
        name_match = re.search(r"(?:name)\s*[:.\-]?\s*([A-Za-z][A-Za-z\s.]{1,45})", text, re.IGNORECASE)
        if name_match:
            candidate = name_match.group(1).split("\n")[0].strip(" .:-")
            if candidate and not any(w in candidate.lower() for w in ("government", "karnataka", "india", "certificate")):
                data["name"] = candidate

        # Category
        cat = self._extract_category(text)
        if cat:
            data["category"] = cat

        return self._finalize_data(data, 0.8)

    def _parse_marks_card(self, text: str) -> dict:
        """Parse SSLC/PUC Marks Card."""
        data = {
            "document_type": "marks_card",
            "name": "",
            "aadhaar_last4": "",
            "income": 0,
            "percentage": 0.0,
            "category": "",
            "bank_name": "",
            "ifsc": "",
            "confidence": 0.5,
        }

        # Percentage - marks card specific
        pct = self._extract_percentage(text)
        if pct > 0:
            data["percentage"] = pct

        # Name
        name_match = re.search(r"(?:name)\s*[:.\-]?\s*([A-Za-z][A-Za-z\s.]{1,45})", text, re.IGNORECASE)
        if name_match:
            candidate = name_match.group(1).split("\n")[0].strip(" .:-")
            if candidate and not any(w in candidate.lower() for w in ("government", "karnataka", "india", "certificate")):
                data["name"] = candidate

        return self._finalize_data(data, 0.8)

    def _parse_caste_certificate(self, text: str) -> dict:
        """Parse Caste Certificate."""
        data = {
            "document_type": "caste_certificate",
            "name": "",
            "aadhaar_last4": "",
            "income": 0,
            "percentage": 0.0,
            "category": "",
            "bank_name": "",
            "ifsc": "",
            "confidence": 0.5,
        }

        cat = self._extract_category(text)
        if cat:
            data["category"] = cat

        # Name extraction
        name_match = re.search(r"(?:name)\s*[:.\-]?\s*([A-Za-z][A-Za-z\s.]{1,45})", text, re.IGNORECASE)
        if name_match:
            candidate = name_match.group(1).split("\n")[0].strip(" .:-")
            if candidate and not any(w in candidate.lower() for w in ("government", "karnataka", "india", "certificate")):
                data["name"] = candidate

        return self._finalize_data(data, 0.8)

    def _parse_bank_passbook(self, text: str) -> dict:
        """Parse Bank Passbook."""
        data = {
            "document_type": "bank_passbook",
            "name": "",
            "aadhaar_last4": "",
            "income": 0,
            "percentage": 0.0,
            "category": "",
            "bank_name": "",
            "ifsc": "",
            "confidence": 0.5,
        }

        bank_name, ifsc = self._extract_bank(text)
        if bank_name:
            data["bank_name"] = bank_name
        if ifsc:
            data["ifsc"] = ifsc

        # Name extraction
        name_match = re.search(r"(?:name)\s*[:.\-]?\s*([A-Za-z][A-Za-z\s.]{1,45})", text, re.IGNORECASE)
        if name_match:
            candidate = name_match.group(1).split("\n")[0].strip(" .:-")
            if candidate and not any(w in candidate.lower() for w in ("government", "karnataka", "india", "certificate")):
                data["name"] = candidate

        return self._finalize_data(data, 0.8)

    def _parse_generic(self, text: str) -> dict:
        """Fallback generic parser."""
        data = {
            "document_type": "generic",
            "name": self._extract_name(text, ""),
            "aadhaar_last4": "",
            "income": self._extract_income(text),
            "percentage": self._extract_percentage(text),
            "category": self._extract_category(text),
            "bank_name": "",
            "ifsc": "",
            "confidence": 0.4,
        }
        return self._finalize_data(data, 0.5)

    # ==================== HELPER METHODS (IMPROVED) ====================

    def _extract_name(self, text: str, document_type: str) -> str:
        """Improved name extraction with multiple strategies."""
        # Strategy 1: Explicit "Name:" label
        name_match = re.search(
            r"(?:student\s+name|candidate\s+name|applicant\s+name|name)\s*[:.\-]?\s*([A-Za-z][A-Za-z\s.]{1,45})",
            text,
            re.IGNORECASE,
        )
        if name_match:
            candidate = name_match.group(1).split("\n")[0].strip(" .:-")
            if candidate and not any(w in candidate.lower() for w in ("government", "karnataka", "india", "certificate")):
                return candidate

        # Strategy 2: Aadhaar-style (name above DOB)
        lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
        for idx, ln in enumerate(lines):
            if re.search(r"(?:dob|date\s*of\s*birth|year\s*of\s*birth|yob)", ln, re.IGNORECASE) and idx > 0:
                prev = lines[idx - 1].strip()
                if re.match(r"^[A-Za-z][A-Za-z\s.]{2,45}$", prev) and "government" not in prev.lower():
                    return prev

        return ""

    def _extract_income(self, text: str) -> float:
        """Improved income extraction with multiple patterns."""
        # Pattern 1: Explicit income with Rs/₹
        income_match = re.search(
            r"(?:annual\s+)?income[^\n\d]{0,30}(?:₹|Rs\.?|INR)?\s*([\d][\d,]*(?:\.\d+)?)",
            text,
            re.IGNORECASE,
        )
        if income_match:
            try:
                val = float(income_match.group(1).replace(",", ""))
                if val > 0:
                    return val
            except ValueError:
                pass

        # Pattern 2: "2.5 Lakh" / "1.5 Lakhs"
        lakh_match = re.search(r"(\d+(?:\.\d+)?)\s*lakh", text, re.IGNORECASE)
        if lakh_match:
            try:
                return float(lakh_match.group(1)) * 100000
            except ValueError:
                pass

        # Pattern 3: "Rs. 2,50,000" or "₹ 2,50,000" anywhere
        rs_match = re.search(r"(?:₹|Rs\.?)\s*([\d][\d,]*(?:\.\d+)?)", text)
        if rs_match:
            try:
                val = float(rs_match.group(1).replace(",", ""))
                if 1000 <= val <= 10000000:  # Sanity check
                    return val
            except ValueError:
                pass

        return 0.0

    def _extract_percentage(self, text: str) -> float:
        """Improved percentage extraction with ratio support."""
        # Pattern 1: Explicit percentage with labels
        pct_match = re.search(
            r"(?:sslc|puc|marks|percentage|aggregate|total|score)[^\n%]{0,40}?(\d{1,3}(?:\.\d+)?)\s*%",
            text,
            re.IGNORECASE,
        )
        if pct_match:
            try:
                val = float(pct_match.group(1))
                if 0 < val <= 100:
                    return val
            except ValueError:
                pass

        # Generic percentage fallback
        any_pct = re.search(r"\b(\d{2}(?:\.\d+)?)\s*%", text)
        if any_pct:
            try:
                val = float(any_pct.group(1))
                if 0 < val <= 100:
                    return val
            except ValueError:
                pass

        # Marks ratio like "528 / 625" or "510 out of 600"
        ratio_match = re.search(r"\b(\d{2,4})\s*(?:/|out\s+of)\s*(\d{2,4})\b", text, re.IGNORECASE)
        if ratio_match:
            try:
                obtained = float(ratio_match.group(1))
                total = float(ratio_match.group(2))
                if total > 0 and 0 < obtained <= total:
                    return round((obtained / total) * 100, 2)
            except ValueError:
                pass
        return 0.0

    def _extract_category(self, text: str) -> str:
        cat_match = re.search(
            r"(?:category|caste)\s*[:.\-]?\s*\b(SC|ST|OBC|EWS|GEN|GENERAL|2A|2B|3A|3B|CAT-1)\b",
            text,
            re.IGNORECASE,
        )
        if cat_match:
            return cat_match.group(1).upper()
        for code in ("OBC", "EWS", "SC", "ST", "GENERAL"):
            if re.search(rf"\b{code}\b", text, re.IGNORECASE):
                return code
        return ""

    def _extract_bank(self, text: str) -> tuple[str, str]:
        bank_name = ""
        if re.search(r"\b(?:SBI|State\s+Bank\s+of\s+India)\b", text, re.IGNORECASE):
            bank_name = "SBI"
        elif re.search(r"\bCanara\s+Bank\b", text, re.IGNORECASE):
            bank_name = "Canara Bank"
        elif re.search(r"\bHDFC\b", text, re.IGNORECASE):
            bank_name = "HDFC"
        elif re.search(r"\bICICI\b", text, re.IGNORECASE):
            bank_name = "ICICI"
        elif re.search(r"\bKarnataka\s+Bank\b", text, re.IGNORECASE):
            bank_name = "Karnataka Bank"

        ifsc_match = IFSC_RE.search(text)
        ifsc = ifsc_match.group(1) if ifsc_match else ""
        if not bank_name and ifsc.startswith("SBIN"):
            bank_name = "SBI"
        return bank_name, ifsc

    def _finalize_data(self, data: dict, base_confidence: float) -> dict:
        """Finalize data with confidence scoring."""
        found = 0
        for k in ("name", "aadhaar_last4", "income", "percentage", "category", "bank_name", "ifsc"):
            if data.get(k):
                # Don't count zeros/empty strings as found
                val = data.get(k)
                if isinstance(val, (int, float)) and val > 0:
                    data["found"] = data.get("found", 0) + 1
                elif isinstance(val, str) and val.strip():
                    data["found"] = data.get("found", 0) + 1

        # Count actual found fields
        found = sum(1 for k in ("name", "aadhaar_last4", "income", "percentage", "category", "bank_name", "ifsc") if data.get(k))
        expected = 7
        confidence = round(min(0.3 + (found / expected) * 0.6, 0.95), 2)
        data["confidence"] = round(confidence, 2)
        return data

    def process_document(self, file_path, document_type: str = ""):
        text = self.extract_text(file_path)
        data = self.extract_structured_data(text, document_type=document_type)
        data["raw_text_excerpt"] = text[:2000]
        return data

    def mask_aadhaar(self, text: str) -> str:
        def mask_match(m):
            aadhaar = "".join(m.groups())
            return f"XXXX-XXXX-{aadhaar[-4:]}"

        masked = AADHAAR_RE.sub(mask_match, text)
        masked = re.sub(r"\b\d{12}\b", lambda m: f"XXXX-XXXX-{m.group()[8:]}", masked)
        return masked


ocr_processor = OCRProcessor()