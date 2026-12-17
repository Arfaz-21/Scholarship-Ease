# 🔌 API Documentation — AI-Powered Citizen Services Platform

Base URL: `http://localhost:3000/api`

---

## 1. Authentication

### `POST /api/auth/register`
Register a new citizen/student account.
- **Body:** `{ "name": "Asha K", "email": "asha@example.com", "phone": "9876543210", "password": "..." }`
- **Response (`201`):** `{ "user": { "id": 1, "name": "Asha K", "email": "asha@example.com" }, "token": "..." }`

### `POST /api/auth/login`
- **Body:** `{ "email": "asha@example.com", "password": "..." }`
- **Response (`200`):** `{ "user": { "id": 1, "name": "Asha K" }, "token": "..." }`

### `GET /api/auth/me`
- **Headers:** `Authorization: Bearer <token>`
- **Response (`200`):** `{ "id": 1, "name": "Asha K", "email": "asha@example.com" }`

---

## 2. Scholarship Dashboard

### `POST /api/scholarships/upload`
Upload a document (`multipart/form-data`).
- **Form Fields:** `file` (PDF/JPG/PNG), `document_type` (`aadhaar` | `income` | `marks_sslc` | `marks_puc` | `sbi_passbook` | `caste`), `user_id`
- **Response (`201`):** `{ "documentId": 12, "filePath": "uploads/...", "documentType": "income" }`

### `POST /api/scholarships/ocr`
Run OCR on an uploaded document and return structured fields.
- **Body:** `{ "documentId": 12 }`
- **Response (`200`):**
  ```json
  {
    "documentId": 12,
    "documentType": "income",
    "rawText": "...",
    "extractedData": {
      "fullName": "Asha K",
      "annualIncome": 120000,
      "issueDate": "2025-12-10",
      "expiryDate": "2026-12-10"
    },
    "expiryAlert": {
      "isExpiringSoon": true,
      "daysRemaining": 6,
      "message": "Your Income Certificate expires in 6 days. Renew it before applying.",
      "redirectUrl": "/certificates?highlight=income-certificate"
    }
  }
  ```

### `GET /api/scholarships`
List all scholarships.

### `GET /api/scholarships/eligible?userId=1`
Return scholarships matched against extracted user profile, including missing documents and any certificate expiry alerts.
- **Response (`200`):**
  ```json
  {
    "eligible": [
      {
        "id": 1,
        "name": "SBI Asha Scholarship",
        "provider": "SBI",
        "matchStatus": "missing_documents",
        "requiredDocuments": ["aadhaar", "income", "marks_puc", "sbi_passbook"],
        "uploadedDocuments": ["aadhaar", "income", "marks_puc"],
        "missingDocuments": ["sbi_passbook"],
        "expiryAlerts": []
      }
    ]
  }
  ```

### `GET /api/scholarships/:id`
Get full details, eligibility criteria, required documents, and official website for a scholarship.

### `GET /api/scholarships/autofill-preview?userId=1&portal=SSP`
Return OCR-extracted user fields mapped to the target portal's form schema (`SSP` or `NSP`) for the Automatic Form-Filling PoC.
- **Response (`200`):**
  ```json
  {
    "portal": "SSP",
    "disclaimer": "Proof of concept: live portal submission requires official SSP/NSP API support and authorization.",
    "fields": {
      "studentName": "Asha K",
      "aadhaarLast4": "4321",
      "annualFamilyIncome": 120000,
      "category": "OBC",
      "sslcPercentage": 88.5,
      "pucPercentage": 84.0
    }
  }
  ```

### `POST /api/scholarships/apply`
- **Body:** `{ "userId": 1, "scholarshipId": 1 }`
- **Response (`200`):** `{ "status": "applied", "appliedAt": "2026-12-04T19:00:00Z" }`

---

## 3. Certificate Dashboard

### `GET /api/certificates/search?q=income`
Fuzzy search certificates and government services by name or category.

### `GET /api/certificates`
List all supported certificates/services (Income, Caste, Passport, PAN, Driving Licence, etc.) with official URLs and required documents.

### `GET /api/certificates/:id`
Get step-by-step application/renewal guide, required documents, and official website.

### `POST /api/user-certificates`
Save a citizen's certificate record for validity and expiry tracking.
- **Body:** `{ "userId": 1, "certificateId": 1, "certificateNumber": "RD001234", "issueDate": "2025-12-10", "expiryDate": "2026-12-10" }`

### `GET /api/user-certificates?userId=1`
List all certificates saved by the user with computed status (`valid`, `expiring_soon`, `expired`).

### `GET /api/user-certificates/expiring?userId=1&days=30`
List certificates expiring within `days` (default `30`) or already expired.

---

## 4. Government Schemes Dashboard

### `POST /api/schemes/assessment`
Submit personalized questionnaire answers (farming, dairy/milk cooperative, small business, student, category, gender, income).
- **Body:** `{ "userId": 1, "isDairyWorker": true, "ownsAgriculturalLand": true, "isSmallBusiness": false, "isStudent": false, "category": "General", "state": "Karnataka" }`

### `GET /api/schemes/recommendations?userId=1&lang=en`
Return matching Central and Karnataka State schemes (`lang`: `en` | `kn`) with benefits, eligibility, required documents, and official website.

### `GET /api/schemes/:id`
Get full details of a scheme.

### `GET /api/schemes/status?userId=1`
Return tracked scheme application statuses (with official portal tracking links where supported).

---

## 5. AI Voice Assistant

### `POST /api/voice/ask`
- **Body:** `{ "question": "What documents do I need for SBI Scholarship?", "language": "en", "context": { "dashboard": "scholarships", "scholarshipId": 1 } }`
- **Response (`200`):** `{ "answer": "...", "language": "en", "suggestedAction": null }`

### `POST /api/voice/transcribe` (Optional when using Whisper)
- **Form Fields:** `audio` (webm/wav), `language` (`en` | `kn`)
- **Response (`200`):** `{ "text": "..." }`
