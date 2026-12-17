# Scholarship Dashboard Implementation Plan

## Current State
- Frontend (React + Vite): Has UI but uses **hardcoded/mock data**
- Backend: **Empty** — only `package.json` in `backend/` folder
- OCR: Simulated with `setTimeout`, returns hardcoded fake data
- Scholarships: Hardcoded list of 3 scholarships
- Eligibility: Hardcoded statuses

---

## Phase 1: Backend Setup (Day 1)
**Goal**: Get Python FastAPI backend running

### 1.1 Create backend directory structure
```
app/
  main.py              # FastAPI app entry point
  modules/
    documents/
      ocr.py           # Real OCR (Tesseract)
    eligibility/
      rule_engine.py   # Deterministic eligibility rules
    assistant/
      providers.py     # AI assistant (Gemini/Tesseract)
    db/
      seed.py          # Seed real scholarship data
```

### 1.2 Install Python dependencies
- `fastapi`, `uvicorn`, `python-dotenv`, `pytesseract`, `pillow`, `pymupdf`
- Install Tesseract OCR binary

### 1.3 Basic API endpoints
- `GET /api/v1/scholarships` — List scholarships
- `POST /api/v1/documents/upload` — Upload + OCR extract
- `GET /api/v1/scholarships/eligible` — Check eligibility

---

## Phase 2: Real OCR Integration (Day 2-3)
**Goal**: Replace simulated OCR with real document text extraction

### 2.1 OCR module
- Use Tesseract OCR with English + Kannada language packs
- Support image (jpg/png) and PDF uploads
- Extract: Name, Aadhaar, Income, Category, Percentage
- Mask Aadhaar (store only last 4 digits)

### 2.2 OCR Confirmation UI
- Show extracted data with confidence scores
- Let student edit/correct extracted values
- "Confirm & Save to Profile" button

---

## Phase 3: Eligibility Engine (Day 4)
**Goal**: Replace hardcoded eligibility with real rule engine

### 3.1 Deterministic rule engine
- Compare user profile vs scholarship rules
- 3-state results: `ELIGIBLE`, `MORE_INFO_NEEDED`, `NOT_ELIGIBLE`
- Clear reasons for each result

### 3.2 Real scholarship data
- Seed with real scholarships:
  - Karnataka SSP Post-Matric
  - NSP Central Sector Scheme
  - SBI Asha Scholarship
  - Vidyasiri Scheme (Karnataka)
- Each with: required documents, income limit, minimum percentage, deadline

---

## Phase 4: Document Checklist (Day 5)
**Goal**: Connect uploaded docs to scholarship requirements

### 4.1 Scholarship-specific checklist
- Show which documents are needed for each scholarship
- Status: Confirmed / Missing / Unconfirmed / Expiring
- "ready_to_apply" indicator

---

## Phase 5: AI Voice Assistant (Day 6)
**Goal**: Working voice Q&A in English + Kannada

### 5.1 Backend AI endpoint
- Gemini Flash (or local model)
- Grounded in scholarship database context

### 5.2 Frontend voice
- Web Speech API for STT/TTS
- Pass scholarship context to questions

---

## Phase 6: Auto-Fill Demo (Day 7)
**Goal**: Show real form-filling preview

### 6.1 Form-fill API
- Map user profile → scholarship form fields
- Remove hardcoded mock data

### 6.2 Preview UI
- Show what auto-filled form looks like
- Highlight missing fields/documents
- Copy JSON / Print summary

---

## How We'll Work
1. I show you the plan for each phase
2. You say "implement Phase X"
3. I write the code
4. You test it
5. Move to next phase

---

**Question: Which phase do you want to start with?**
- **Phase 1: Backend Setup** (recommended — foundation for everything else)
