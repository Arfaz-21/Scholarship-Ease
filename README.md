# 🚀 AI-Powered Citizen Services Platform

**Current ScholarEase setup** — See [the active architecture, test commands and local demo](docs/ScholarEase.md). The broader platform plan below includes features still in development.

**A unified platform to help Indian citizens access scholarships, certificates, and government schemes with AI assistance.**

---

## 📖 Overview

This platform addresses the challenge of fragmented government services by providing:

1. **Scholarship Dashboard** - Upload documents, automatic eligibility checking, AI guidance
2. **Certificate Dashboard** - Search services, official website links, renewal tracking
3. **Government Schemes Dashboard** - Personalized recommendations based on user profile

**Languages:** Kannada + English  
**Timeline:** 2 weeks (Dec 1-14, 2026)  
**Team:** 4 Developers

---

## 🎯 Key Features

### Dashboard 1: Scholarships
- 📄 Document upload (Aadhaar, Income Certificate, Marks Cards)
- 🔍 OCR text extraction
- ✅ Automatic eligibility checking
- 📋 Document requirements display
- ⚠️ Missing documents & certificate expiry alerts (redirects to Certificate Dashboard for renewal)
- 📝 Automatic form-filling PoC (SSP / NSP mock form pre-filled from OCR data)
- 🤖 AI voice assistant guidance

### Dashboard 2: Certificates
- 🔎 Search for government services
- 🔗 Official website redirection
- 📝 Required documents list
- 📅 Certificate expiry tracking
- 🔔 Renewal reminders
- 💾 Certificate management

### Dashboard 3: Government Schemes
- 📊 Personalized assessment questionnaire
- 🎯 Scheme recommendations (Central + Karnataka State)
- 🌐 Bilingual display (Kannada/English)
- 📱 Application tracking
- 🤖 AI explanation of eligibility

---

## 🛠️ Tech Stack

### Frontend
- **Framework:** React 18 + Vite
- **Styling:** Tailwind CSS
- **UI Components:** Shadcn/ui or Chakra UI
- **Routing:** React Router v6
- **State:** React Context API / Zustand

### Backend
- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Database:** SQLite (demo) / PostgreSQL (production)
- **File Upload:** Multer
- **API:** REST

### AI/ML Services
- **OCR:** Tesseract.js + OCR.space API
- **Voice (STT):** Web Speech API + OpenAI Whisper
- **Voice (TTS):** Google TTS / Web Speech Synthesis
- **AI Chat:** OpenAI GPT-4 or Anthropic Claude
- **NLP:** Custom eligibility & recommendation engines

---

## 📁 Project Structure

```
5-PBL/
├── frontend/                    # React application
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   ├── pages/               # Dashboard pages
│   │   ├── services/            # API calls
│   │   ├── utils/               # Helper functions
│   │   └── App.jsx
│   └── package.json
│
├── backend/                     # Express API
│   ├── src/
│   │   ├── routes/              # API endpoints
│   │   ├── controllers/         # Business logic
│   │   ├── models/              # Database models
│   │   ├── services/            # AI/ML integrations
│   │   └── server.js
│   └── package.json
│
├── ai-service/                  # AI/ML processing
│   ├── ocr_processor.js
│   ├── eligibility_matcher.js
│   ├── recommendation_engine.js
│   └── voice_assistant.js
│
├── database/                    # Database files
│   ├── schema.sql
│   └── citizen_services.db
│
├── docs/                        # Documentation
│   ├── IMPLEMENTATION_PLAN.md   # Detailed 14-day plan
│   ├── TEAM_TASKS.md            # Task distribution
│   └── API_DOCUMENTATION.md
│
└── README.md                    # This file
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Git

### 1. Clone Repository
```bash
git clone <repository-url>
cd 5-PBL
```

### 2. Setup Backend
```bash
cd backend
npm install
cp .env.example .env
# Add your API keys to .env
npm run dev
```

Backend runs at: `http://localhost:3000`

### 3. Setup Frontend
```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173`

### 4. Setup Database
```bash
cd database
# SQLite database will be created automatically on first run
# Or manually run:
sqlite3 citizen_services.db < schema.sql
```

---

## 🔑 Environment Variables

Create `.env` files in both `frontend/` and `backend/`:

### Backend `.env`
```env
PORT=3000
DATABASE_URL=../database/citizen_services.db

# OpenAI (for Whisper & GPT-4)
OPENAI_API_KEY=your_key_here

# OCR.space (backup OCR)
OCR_SPACE_API_KEY=your_key_here

# Google Cloud (for Kannada TTS)
GOOGLE_TTS_API_KEY=your_key_here

# Optional: Anthropic Claude
ANTHROPIC_API_KEY=your_key_here
```

### Frontend `.env`
```env
VITE_API_BASE_URL=http://localhost:3000/api
```

---

## 📚 Documentation

- **[Implementation Plan](IMPLEMENTATION_PLAN.md)** - Detailed 14-day development plan
- **[Team Tasks](TEAM_TASKS.md)** - Task distribution for 4 developers
- **[API Documentation](docs/API_DOCUMENTATION.md)** - API endpoints reference
- **[CLAUDE.md](CLAUDE.md)** - Project context for AI assistance

---

## 👥 Team Roles

### Developer 1: Frontend Lead
- React components
- UI/UX implementation
- Responsive design
- State management

### Developer 2: Backend Lead
- REST API development
- Database design
- File upload handling
- Authentication

### Developer 3: AI/ML Engineer
- OCR implementation
- Eligibility matching
- Recommendation engine
- Voice assistant integration

### Developer 4: Full-Stack / Integration
- Frontend-backend integration
- End-to-end testing
- Deployment
- Demo preparation

---

## 📅 Timeline (14 Days)

### Week 1 (Dec 1-8)
- **Day 1-2:** Foundation & setup
- **Day 3-5:** Scholarship Dashboard
- **Day 6-8:** Certificate Dashboard

### Week 2 (Dec 9-14)
- **Day 9-11:** Government Schemes Dashboard
- **Day 12-13:** Voice Assistant integration
- **Day 14:** Testing, polish, demo prep

---

## 🧪 Testing

### Run Backend Tests
```bash
cd backend
npm test
```

### Run Frontend Tests
```bash
cd frontend
npm test
```

### Manual Testing Checklist
- [ ] Upload documents (Aadhaar, Income, Marks)
- [ ] OCR extracts data correctly
- [ ] Eligible scholarships display
- [ ] Certificate search works
- [ ] Expiry alerts show
- [ ] Assessment form completes
- [ ] Schemes recommended correctly
- [ ] Voice assistant responds
- [ ] Mobile responsive

---

## 🎯 Demo Script

### 1. Scholarship Dashboard (5 min)
1. Upload Aadhaar card → OCR extracts name, number
2. Upload Income Certificate → Extracts family income
3. Upload Marks Card → Extracts percentage
4. View eligible scholarships
5. Click SBI Scholarship → Shows missing document (SBI passbook)
6. Voice assistant explains eligibility

### 2. Certificate Dashboard (3 min)
1. Search "Income Certificate"
2. View official website & required documents
3. Add existing certificate with expiry date
4. View renewal alert

### 3. Government Schemes Dashboard (3 min)
1. Complete assessment (farmer + dairy + student)
2. View personalized recommendations
3. Toggle to Kannada language
4. View scheme details
5. Voice assistant explains PM-Kisan scheme

---

## 📊 Sample Data

The platform includes demo data for:
- **15 Scholarships** (NSP, SSP, SBI, Merit-based, etc.)
- **25 Certificates** (Income, Caste, Passport, PAN, DL, etc.)
- **20 Government Schemes** (PM-Kisan, MUDRA, Ayushman Bharat, etc.)

Located in: `database/seed_data.sql`

---

## 🛡️ Security Considerations

- Sensitive documents stored securely
- API keys in environment variables (not committed)
- Input validation on all endpoints
- File upload restrictions (size, type)
- CORS configured properly
- SQL injection prevention
- XSS protection

---

## 🌟 Future Enhancements

- [ ] Real government API integrations (SSP, NSP)
- [ ] Multi-language support (Hindi, Tamil, Telugu)
- [ ] Mobile app (React Native)
- [ ] Browser extension for auto-fill
- [ ] SMS/Email notifications
- [ ] Biometric authentication
- [ ] Blockchain for certificate verification
- [ ] Chatbot for 24/7 support

---

## 🤝 Contributing

We're a team of 4 building this for a 2-week demo. For questions or issues:

1. Check [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)
2. Check [TEAM_TASKS.md](TEAM_TASKS.md)
3. Ask in team chat
4. Create an issue (if Git repo setup)

---

## 📄 License

[Add appropriate license - e.g., MIT]

---

## 👏 Acknowledgments

- Government of India (scholarship/scheme data)
- Government of Karnataka (state schemes)
- OpenAI (Whisper, GPT-4)
- Tesseract OCR
- Open source community

---

## 📞 Contact

**Team:** [Your Team Name]  
**Project Duration:** Dec 1-14, 2026  
**Institution:** [Your College/Organization]

---

## 🚨 Getting Help

**Stuck on setup?** See [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) → "Getting Started"  
**API not working?** Check `.env` files and API keys  
**Frontend not connecting?** Verify `VITE_API_BASE_URL` and backend is running  
**OCR failing?** Check image quality and Tesseract.js installation  

---

**Built with ❤️ by a team of 4 nice vibe coders** 🚀

**Current Date:** December 4, 2026  
**Let's make government services accessible to everyone!**
