# 👥 Team Task Distribution - AI Citizen Services Platform

**Timeline:** Dec 1, 2026 → Dec 14, 2026 (14 days)  
**Team:** 4 Developers

---

## 📋 Developer 1: Frontend Lead

**Primary Stack:** React, Vite, Tailwind CSS, JavaScript  
**Focus:** User Interface & Experience

### Week 1: Foundation + Dashboards 1 & 2

#### Day 1-2: Setup & Foundation
- [ ] Initialize React + Vite project
- [ ] Setup Tailwind CSS
- [ ] Install UI component library (Shadcn/ui or Chakra UI)
- [ ] Setup React Router
- [ ] Create layout structure (Header, Sidebar, Main)
- [ ] Create Home page with 3 dashboard cards
- [ ] Setup state management (Context API or Zustand)

**Files to Create:**
```
frontend/
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── components/
│   │   └── Layout.jsx
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── ScholarshipDashboard.jsx
│   │   ├── CertificateDashboard.jsx
│   │   └── SchemesDashboard.jsx
│   └── index.css
├── package.json
├── vite.config.js
└── tailwind.config.js
```

#### Day 3-5: Scholarship Dashboard UI
- [ ] Document upload component (drag & drop)
- [ ] File preview cards (show uploaded docs)
- [ ] OCR result display (extracted data)
- [ ] Scholarship cards list
- [ ] Eligibility badge (Eligible/Not Eligible)
- [ ] Document requirements checklist
- [ ] Missing documents alert
- [ ] Form auto-fill demonstration section
- [ ] Loading spinners
- [ ] Success/error toasts

**Components to Build:**
```jsx
// src/components/scholarship/
- DocumentUpload.jsx
- FilePreview.jsx
- OCRResultDisplay.jsx
- ScholarshipCard.jsx
- EligibilityBadge.jsx
- DocumentChecklist.jsx
- AutoFillDemo.jsx
```

#### Day 6-8: Certificate Dashboard UI
- [ ] Search bar with autocomplete
- [ ] Certificate/service cards
- [ ] Details modal (shows website, docs needed)
- [ ] Certificate management list (user's certificates)
- [ ] Expiry date display
- [ ] Renewal alert banner
- [ ] Filter by category
- [ ] "Add Certificate" form

**Components to Build:**
```jsx
// src/components/certificate/
- SearchBar.jsx
- CertificateCard.jsx
- CertificateModal.jsx
- UserCertificateList.jsx
- ExpiryAlert.jsx
- AddCertificateForm.jsx
```

### Week 2: Dashboard 3 + Voice UI + Polish

#### Day 9-11: Schemes Dashboard UI
- [ ] Multi-step assessment form
- [ ] Progress stepper
- [ ] Scheme recommendation cards
- [ ] Scheme details page
- [ ] Application tracking timeline
- [ ] Filter by category (farmer, student, business)
- [ ] Bilingual display (Kannada + English toggle)

**Components to Build:**
```jsx
// src/components/schemes/
- AssessmentForm.jsx
- ProgressStepper.jsx
- SchemeCard.jsx
- SchemeDetails.jsx
- ApplicationTimeline.jsx
- LanguageToggle.jsx
```

#### Day 12-13: Voice Assistant UI
- [ ] Voice interface button (mic icon)
- [ ] Audio waveform animation
- [ ] Speech-to-text display
- [ ] Chat conversation UI
- [ ] Text-to-speech playback controls
- [ ] Integrate voice button on all 3 dashboards

**Components to Build:**
```jsx
// src/components/voice/
- VoiceButton.jsx
- VoiceChat.jsx
- Waveform.jsx
```

#### Day 14: Polish & Testing
- [ ] Responsive design testing (mobile, tablet, desktop)
- [ ] Dark mode (optional)
- [ ] Loading states everywhere
- [ ] Error handling UI
- [ ] Final UI polish
- [ ] Browser testing (Chrome, Firefox)

---

## 📋 Developer 2: Backend Lead

**Primary Stack:** Node.js, Express, SQLite, REST APIs  
**Focus:** Server & Data Management

### Week 1: Foundation + API for Dashboards 1 & 2

#### Day 1-2: Setup & Foundation
- [ ] Initialize Node.js project
- [ ] Setup Express server
- [ ] Setup SQLite database
- [ ] Create database schema
- [ ] Setup file upload (Multer)
- [ ] CORS configuration
- [ ] Environment variables (.env)
- [ ] Basic authentication (optional)
- [ ] Error handling middleware

**Files to Create:**
```
backend/
├── src/
│   ├── server.js
│   ├── config/
│   │   └── database.js
│   ├── middleware/
│   │   └── errorHandler.js
│   └── routes/
├── uploads/
├── package.json
└── .env.example
```

**Initial Setup:**
```bash
npm init -y
npm install express cors dotenv multer sqlite3
npm install --save-dev nodemon
```

#### Day 3-5: Scholarship Dashboard API
- [ ] `POST /api/scholarships/upload` - Upload document
- [ ] `GET /api/scholarships` - Get all scholarships
- [ ] `GET /api/scholarships/eligible` - Get eligible scholarships
- [ ] `GET /api/scholarships/:id` - Get scholarship details
- [ ] `POST /api/scholarships/apply` - Mark as applied
- [ ] Store uploaded files securely
- [ ] Seed scholarship data

**Files to Create:**
```javascript
// src/routes/scholarship.js
// src/controllers/scholarshipController.js
// src/models/scholarshipModel.js
```

**Sample Scholarship Data:**
```javascript
{
  name: "SBI Scholarship",
  provider: "SBI",
  eligibility: {
    minIncome: 0,
    maxIncome: 250000,
    minMarks: 60,
    categories: ["SC", "ST", "OBC"]
  },
  requiredDocs: ["aadhaar", "income", "marks", "sbi_passbook"],
  website: "https://sbi.co.in/scholarship",
  amount: "Rs 10,000/year",
  deadline: "2027-03-31"
}
```

#### Day 6-8: Certificate Dashboard API
- [ ] `GET /api/certificates/search?q=income` - Search
- [ ] `GET /api/certificates` - Get all certificates
- [ ] `GET /api/certificates/:id` - Get certificate details
- [ ] `POST /api/user-certificates` - Add user certificate
- [ ] `GET /api/user-certificates` - Get user's certificates
- [ ] `GET /api/user-certificates/expiring` - Get expiring soon
- [ ] Seed certificate data

**Files to Create:**
```javascript
// src/routes/certificate.js
// src/controllers/certificateController.js
// src/models/certificateModel.js
```

**Sample Certificate Data:**
```javascript
{
  name: "Income Certificate",
  category: "Government",
  officialWebsite: "https://sevasindhu.karnataka.gov.in",
  requiredDocs: ["aadhaar", "ration_card", "salary_slip"],
  processingTime: "7-15 days",
  validityPeriod: 6, // months
  description: "Certificate issued to prove annual family income"
}
```

### Week 2: Dashboard 3 API + Integration

#### Day 9-11: Schemes Dashboard API
- [ ] `POST /api/schemes/assessment` - Submit assessment
- [ ] `GET /api/schemes/recommendations` - Get recommendations
- [ ] `GET /api/schemes` - Get all schemes
- [ ] `GET /api/schemes/:id` - Get scheme details
- [ ] `POST /api/schemes/apply` - Mark as applied
- [ ] `GET /api/schemes/applications` - Get applications
- [ ] Recommendation algorithm implementation
- [ ] Seed scheme data (central + Karnataka state)

**Files to Create:**
```javascript
// src/routes/schemes.js
// src/controllers/schemesController.js
// src/models/schemesModel.js
// src/services/recommendationEngine.js
```

**Sample Scheme Data:**
```javascript
{
  name: "PM-Kisan Samman Nidhi",
  nameKannada: "ಪ್ರಧಾನ ಮಂತ್ರಿ ಕಿಸಾನ್ ಸಮ್ಮಾನ್ ನಿಧಿ",
  level: "central",
  category: "farmer",
  eligibility: {
    occupation: ["farmer"],
    landOwnership: true
  },
  benefits: "Rs 6,000/year in 3 installments",
  benefitsKannada: "ವರ್ಷಕ್ಕೆ ರೂ 6,000 3 ಕಂತುಗಳಲ್ಲಿ",
  officialWebsite: "https://pmkisan.gov.in",
  requiredDocs: ["aadhaar", "land_records", "bank_passbook"]
}
```

#### Day 12-13: Voice Assistant API
- [ ] `POST /api/voice/transcribe` - Speech to text
- [ ] `POST /api/voice/speak` - Text to speech
- [ ] `POST /api/voice/chat` - Chat with AI
- [ ] Context management
- [ ] Integration with AI/ML service

**Files to Create:**
```javascript
// src/routes/voice.js
// src/controllers/voiceController.js
// src/services/aiService.js
```

#### Day 14: Testing & Documentation
- [ ] API testing with Postman/Thunder Client
- [ ] Error handling improvements
- [ ] API documentation (README)
- [ ] Database backup
- [ ] Demo data verification

---

## 📋 Developer 3: AI/ML Engineer

**Primary Stack:** Python, Tesseract.js, OpenAI API, NLP  
**Focus:** AI/ML Features

### Week 1: OCR + Eligibility Matching

#### Day 1-2: Setup & Research
- [ ] Research OCR libraries (Tesseract.js, OCR.space)
- [ ] Setup Python environment (if needed)
- [ ] Get API keys (OpenAI, OCR.space)
- [ ] Test sample document extraction
- [ ] Document preprocessing research

#### Day 3-5: OCR Implementation
- [ ] Integrate Tesseract.js for browser-based OCR
- [ ] Image preprocessing (brightness, contrast, rotation)
- [ ] Extract data from Aadhaar card
  - Name, Aadhaar number, DOB, Address
- [ ] Extract data from Income Certificate
  - Name, Family income, Issued date, Validity
- [ ] Extract data from Marks Cards
  - Name, Roll number, Marks, Percentage, Class
- [ ] Structure extracted data into JSON
- [ ] Validation & error handling
- [ ] Fallback to OCR.space API if Tesseract fails

**Output Format:**
```javascript
{
  documentType: "aadhaar",
  extractedData: {
    name: "Rajesh Kumar",
    aadhaarNumber: "1234-5678-9012",
    dob: "15/08/2000",
    address: "Bangalore, Karnataka"
  },
  confidence: 0.92,
  rawText: "..."
}
```

**Files to Create:**
```javascript
// ai-service/
- ocr_processor.js
- image_preprocessor.js
- data_extractor.js
- validators.js
```

#### Day 6-8: Eligibility Matching Algorithm
- [ ] Design eligibility matching logic
- [ ] Match income criteria
- [ ] Match marks/percentage criteria
- [ ] Match category (SC/ST/OBC/General)
- [ ] Match age criteria
- [ ] Calculate eligibility score
- [ ] Rank scholarships by relevance
- [ ] Handle edge cases (missing data, partial matches)

**Eligibility Logic:**
```javascript
function checkEligibility(userData, scholarship) {
  let score = 0;
  
  // Income check
  if (userData.income <= scholarship.maxIncome) score += 30;
  
  // Marks check
  if (userData.marks >= scholarship.minMarks) score += 30;
  
  // Category check
  if (scholarship.categories.includes(userData.category)) score += 20;
  
  // Age check
  if (userData.age <= scholarship.maxAge) score += 20;
  
  return {
    eligible: score >= 70,
    score: score,
    reasons: generateReasons(userData, scholarship)
  };
}
```

**Files to Create:**
```javascript
// ai-service/
- eligibility_matcher.js
- scoring_engine.js
```

### Week 2: Recommendation Engine + Voice Assistant

#### Day 9-11: Scheme Recommendation Engine
- [ ] Design recommendation algorithm
- [ ] Match user profile to schemes
- [ ] Multi-factor scoring:
  - Occupation match
  - Activity match (farming, business, dairy)
  - Location match (state schemes)
  - Demographics match (age, gender, category)
- [ ] Rank schemes by relevance
- [ ] Generate personalized explanations
- [ ] Bilingual support (Kannada + English)

**Recommendation Logic:**
```javascript
function recommendSchemes(assessment, allSchemes) {
  return allSchemes
    .map(scheme => ({
      scheme,
      score: calculateRelevanceScore(assessment, scheme),
      reason: generateReason(assessment, scheme)
    }))
    .filter(s => s.score >= 50)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10); // Top 10
}
```

**Files to Create:**
```javascript
// ai-service/
- recommendation_engine.js
- scheme_matcher.js
```

#### Day 12-13: Voice Assistant Integration
- [ ] Integrate Web Speech API (browser STT)
- [ ] Integrate OpenAI Whisper (server STT fallback)
- [ ] Integrate OpenAI GPT-4 for chat
- [ ] Context-aware responses:
  - Scholarship guidance
  - Certificate application help
  - Scheme eligibility explanation
- [ ] Simple language generation
- [ ] Kannada language support
  - Google TTS for Kannada output
  - Translation for Kannada responses
- [ ] Conversation memory (track context)

**Voice Assistant Prompts:**
```javascript
const systemPrompt = `
You are a helpful assistant for Indian citizens navigating government services.
Explain things in simple language. Be patient and friendly.
Help with:
- Scholarship applications
- Certificate processes
- Government schemes

Current context: ${dashboard} dashboard
User's data: ${userData}
`;
```

**Files to Create:**
```javascript
// ai-service/
- voice_assistant.js
- speech_processor.js
- tts_service.js
- conversation_manager.js
```

#### Day 14: Testing & Optimization
- [ ] Test OCR with various document qualities
- [ ] Test eligibility matching accuracy
- [ ] Test recommendation relevance
- [ ] Test voice assistant responses
- [ ] Optimize API calls (reduce costs)
- [ ] Error handling & fallbacks

---

## 📋 Developer 4: Full-Stack / Integration

**Primary Stack:** JavaScript/Python, APIs, Testing, DevOps  
**Focus:** Integration & Testing

### Week 1: Frontend-Backend Integration + Testing

#### Day 1-2: Setup & Coordination
- [ ] Setup Git repository
- [ ] Create branching strategy
- [ ] Setup project management (Trello/Notion)
- [ ] Help team with environment setup
- [ ] Create .env.example files
- [ ] Setup API base URL configuration
- [ ] CORS configuration testing

#### Day 3-5: Scholarship Dashboard Integration
- [ ] Connect document upload to backend
- [ ] Display uploaded files from backend
- [ ] Trigger OCR processing
- [ ] Display OCR results in frontend
- [ ] Fetch eligible scholarships
- [ ] Display scholarship details
- [ ] Handle loading states
- [ ] Error handling (upload failures, OCR errors)
- [ ] End-to-end testing

**Integration Points:**
```javascript
// Frontend API service
export const scholarshipAPI = {
  uploadDocument: (file) => axios.post('/api/scholarships/upload', formData),
  processOCR: (fileId) => axios.post('/api/scholarships/ocr', { fileId }),
  getEligibleScholarships: () => axios.get('/api/scholarships/eligible'),
  getScholarshipDetails: (id) => axios.get(`/api/scholarships/${id}`)
};
```

#### Day 6-8: Certificate Dashboard Integration
- [ ] Connect search to backend
- [ ] Display search results
- [ ] Fetch certificate details
- [ ] Add user certificate
- [ ] Fetch user's certificates
- [ ] Display expiry alerts
- [ ] Test search functionality
- [ ] Test certificate lifecycle
- [ ] End-to-end testing

**Integration Points:**
```javascript
// Frontend API service
export const certificateAPI = {
  searchCertificates: (query) => axios.get(`/api/certificates/search?q=${query}`),
  getCertificateDetails: (id) => axios.get(`/api/certificates/${id}`),
  addUserCertificate: (data) => axios.post('/api/user-certificates', data),
  getUserCertificates: () => axios.get('/api/user-certificates'),
  getExpiringCertificates: () => axios.get('/api/user-certificates/expiring')
};
```

### Week 2: Schemes Integration + Voice + Deployment

#### Day 9-11: Schemes Dashboard Integration
- [ ] Connect assessment form to backend
- [ ] Submit assessment data
- [ ] Fetch personalized recommendations
- [ ] Display schemes in Kannada/English
- [ ] Fetch scheme details
- [ ] Mark scheme as applied
- [ ] Track application status
- [ ] Test recommendation accuracy
- [ ] End-to-end testing

**Integration Points:**
```javascript
// Frontend API service
export const schemesAPI = {
  submitAssessment: (data) => axios.post('/api/schemes/assessment', data),
  getRecommendations: () => axios.get('/api/schemes/recommendations'),
  getSchemeDetails: (id) => axios.get(`/api/schemes/${id}`),
  applyToScheme: (id) => axios.post('/api/schemes/apply', { schemeId: id }),
  getApplications: () => axios.get('/api/schemes/applications')
};
```

#### Day 12-13: Voice Assistant Integration
- [ ] Connect voice button to backend
- [ ] Implement speech-to-text flow
- [ ] Send transcribed text to AI
- [ ] Display AI response
- [ ] Implement text-to-speech playback
- [ ] Test voice across all dashboards
- [ ] Handle errors (mic permission, network)
- [ ] Test in different browsers
- [ ] Optimize for mobile

**Integration Points:**
```javascript
// Frontend API service
export const voiceAPI = {
  transcribe: (audioBlob) => axios.post('/api/voice/transcribe', formData),
  chat: (message, context) => axios.post('/api/voice/chat', { message, context }),
  speak: (text, language) => axios.post('/api/voice/speak', { text, language })
};
```

#### Day 14: Deployment & Demo Prep
- [ ] Final testing (all features)
- [ ] Bug fixes
- [ ] Performance optimization
- [ ] Setup local demo
- [ ] Prepare demo data
- [ ] Write setup instructions (README)
- [ ] Create demo script
- [ ] Practice demo run
- [ ] Video/screenshots for presentation
- [ ] Backup database

---

## 📅 Daily Standup Template

**Time:** 10:00 AM daily (15 minutes)

Everyone answers:
1. ✅ What did I complete yesterday?
2. 🎯 What will I work on today?
3. 🚧 Any blockers?

**Example:**
```
Dev 1 (Frontend):
✅ Created document upload component
🎯 Today: Build scholarship card list
🚧 Waiting for API endpoint from Dev 2

Dev 2 (Backend):
✅ Setup database schema
🎯 Today: Create scholarship API endpoints
🚧 None

Dev 3 (AI/ML):
✅ Tested Tesseract.js with sample Aadhaar
🎯 Today: Extract data from income certificate
🚧 Low accuracy on poor quality scans - need preprocessing

Dev 4 (Integration):
✅ Setup Git repo, helped with CORS
🎯 Today: Test document upload flow
🚧 None
```

---

## 🔄 Collaboration Points

### Frontend ↔ Backend
- **API contracts** - Agree on endpoint structure first
- **Data formats** - Standardize response formats
- **Error codes** - Unified error handling

### Backend ↔ AI/ML
- **Service interface** - How backend calls AI service
- **Response format** - Structured data from OCR/AI
- **Error handling** - Fallback strategies

### Everyone ↔ Integration
- **Daily sync** - Quick update on progress
- **Testing help** - Integration dev tests features
- **Bug reports** - Track issues in shared doc

---

## 🎯 Definition of Done (DoD)

A task is complete when:
- [ ] Code is written and committed
- [ ] Locally tested and working
- [ ] Integrated with other components (if applicable)
- [ ] Error handling added
- [ ] Loading states added (UI)
- [ ] Team reviewed (quick sync)
- [ ] No breaking bugs

---

## 🆘 Escalation Path

**Stuck < 30 min?** → Google, documentation  
**Stuck 30-60 min?** → Ask in team chat  
**Stuck > 60 min?** → Quick call with team member  
**Major blocker?** → Team huddle, re-plan if needed

---

## 🏆 Success Checklist (End of Week 2)

### Scholarship Dashboard
- [ ] Upload Aadhaar, Income, Marks cards
- [ ] OCR extracts data accurately
- [ ] Shows eligible scholarships
- [ ] Shows document requirements
- [ ] Highlights missing documents

### Certificate Dashboard
- [ ] Search works
- [ ] Shows official websites
- [ ] Can add user certificates
- [ ] Shows expiry alerts

### Schemes Dashboard
- [ ] Assessment form works
- [ ] Shows personalized recommendations
- [ ] Displays in Kannada + English
- [ ] Shows scheme details

### Voice Assistant
- [ ] Voice input works
- [ ] AI responds helpfully
- [ ] Text-to-speech works
- [ ] Works on all 3 dashboards

### Integration
- [ ] All features connected
- [ ] No critical bugs
- [ ] Demo data loaded
- [ ] Ready to present

---

**Let's build something awesome! 🚀**
