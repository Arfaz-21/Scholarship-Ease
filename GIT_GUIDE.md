# 🚀 Git Setup & Branching Strategy

## Step 1: Initialize & First Commit (Main Branch)

```bash
# You're already in C:\5-PBL directory

# Check status
git status

# Add all files
git add .

# First commit with all documentation
git commit -m "Initial commit: Project documentation and structure

- Added comprehensive implementation plan (14-day sprint)
- Added team task distribution for 4 developers
- Added project analysis and architecture
- Added README with setup instructions
- Added quick reference guide
- Configured frontend and backend package.json
- Added .gitignore for Node.js projects

Ready to start development!

Co-Authored-By: Claude Code <noreply@anthropic.com>"

# Create GitHub repo (do this on GitHub website first!)
# Then connect and push:
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git branch -M main
git push -u origin main
```

---

## Step 2: Create 4 Development Branches

After pushing to main, create branches for each developer:

```bash
# Create and push branch for Developer 1 (Frontend)
git checkout -b dev-frontend
git push -u origin dev-frontend

# Back to main
git checkout main

# Create and push branch for Developer 2 (Backend)
git checkout -b dev-backend
git push -u origin dev-backend

# Back to main
git checkout main

# Create and push branch for Developer 3 (AI/ML)
git checkout -b dev-ai-ml
git push -u origin dev-ai-ml

# Back to main
git checkout main

# Create and push branch for Developer 4 (Integration)
git checkout -b dev-integration
git push -u origin dev-integration

# Back to main
git checkout main
```

---

## Step 3: Branching Strategy

### Branch Structure
```
main (protected)
 ├── dev-frontend     (Developer 1)
 ├── dev-backend      (Developer 2)
 ├── dev-ai-ml        (Developer 3)
 └── dev-integration  (Developer 4)
```

### Workflow

**Each developer:**
1. Works on their own branch
2. Commits frequently (after each feature)
3. Pushes to their branch daily
4. Creates PR to `main` when feature is complete

**Integration points:**
- Dev 4 (Integration) merges others' branches to test
- Daily: Pull from `main` to stay updated
- Weekly: Merge working features to `main`

---

## Step 4: Daily Git Routine

### Morning (Start of Day)
```bash
# Pull latest changes from main
git checkout main
git pull origin main

# Switch to your branch
git checkout dev-YOUR-BRANCH
git merge main  # Merge main into your branch
```

### During Day (After Each Feature)
```bash
# Check what changed
git status

# Add files
git add .

# Commit with clear message
git commit -m "Add document upload component

- Created FileUpload.jsx
- Added drag-and-drop support
- Styled with Tailwind CSS"

# Push to your branch
git push origin dev-YOUR-BRANCH
```

### End of Day
```bash
# Make sure everything is pushed
git push origin dev-YOUR-BRANCH
```

---

## Step 5: Creating Pull Requests

When a feature is complete and tested:

```bash
# Make sure your branch is up to date
git checkout dev-YOUR-BRANCH
git pull origin main
git merge main

# Fix any conflicts if needed
# Then push
git push origin dev-YOUR-BRANCH

# Go to GitHub and create Pull Request:
# dev-YOUR-BRANCH → main
```

---

## Step 6: Branch Protection Rules (Optional - Recommended)

On GitHub, set these rules for `main` branch:
- ✅ Require pull request reviews before merging
- ✅ Require status checks to pass
- ✅ No direct pushes to main (always via PR)

This prevents accidental breaking of main branch.

---

## Git Commands Cheat Sheet

### Check Status
```bash
git status                    # See what changed
git log --oneline            # See commit history
git branch                   # See all branches
git branch -a                # See all branches (including remote)
```

### Switching Branches
```bash
git checkout main            # Switch to main
git checkout dev-frontend    # Switch to frontend branch
git checkout -b new-feature  # Create and switch to new branch
```

### Pulling Updates
```bash
git pull origin main         # Pull from main
git pull origin dev-frontend # Pull from frontend branch
```

### Pushing Changes
```bash
git push origin main         # Push to main
git push origin dev-frontend # Push to frontend branch
git push -u origin NEW-BRANCH # First push of new branch
```

### Merging
```bash
# Merge main into your branch (to get updates)
git checkout dev-YOUR-BRANCH
git merge main

# Merge your branch into main (after PR approval)
git checkout main
git merge dev-YOUR-BRANCH
```

### Undoing Changes
```bash
git checkout -- FILE         # Discard changes in file
git reset HEAD FILE          # Unstage file
git reset --soft HEAD~1      # Undo last commit (keep changes)
git reset --hard HEAD~1      # Undo last commit (discard changes)
```

### Conflicts Resolution
```bash
# When merge has conflicts:
# 1. Open conflicted files
# 2. Look for <<<<<<< HEAD markers
# 3. Edit to resolve conflicts
# 4. Remove markers
# 5. Add resolved files
git add RESOLVED_FILE
# 6. Continue merge
git commit
```

---

## Developer Branch Assignments

### Developer 1: `dev-frontend`
**Works on:**
- `frontend/` directory
- React components, pages, styling
- UI/UX implementation

**Commits:**
```bash
git commit -m "Add Scholarship Dashboard UI"
git commit -m "Create document upload component"
git commit -m "Style with Tailwind CSS"
```

### Developer 2: `dev-backend`
**Works on:**
- `backend/` directory
- API endpoints, database, server
- File upload handling

**Commits:**
```bash
git commit -m "Setup Express server"
git commit -m "Create scholarship API endpoints"
git commit -m "Add SQLite database schema"
```

### Developer 3: `dev-ai-ml`
**Works on:**
- `ai-service/` directory
- OCR, eligibility matching, recommendations
- Voice assistant integration

**Commits:**
```bash
git commit -m "Implement Tesseract OCR"
git commit -m "Add eligibility matching algorithm"
git commit -m "Integrate OpenAI Whisper API"
```

### Developer 4: `dev-integration`
**Works on:**
- Connecting frontend to backend
- Testing all features
- Bug fixes across the stack
- Deployment setup

**Commits:**
```bash
git commit -m "Connect upload UI to backend API"
git commit -m "Fix CORS issues"
git commit -m "Add error handling for OCR failures"
```

---

## Merge Schedule (Recommended)

### Daily Micro-Merges
- Developers push to their branches
- Dev 4 pulls and tests integration

### Mid-Week Merge (Day 7)
- Merge completed Dashboard 1 & 2 to `main`
- All developers pull latest `main`

### Pre-Demo Merge (Day 13)
- Merge all completed features to `main`
- Final testing on `main` branch
- Create `demo` branch from `main` (backup)

### Demo Day (Day 14)
- Run demo from `main` branch
- Keep `demo` branch as snapshot

---

## Example Timeline with Git

**Day 1-2:**
```bash
# Everyone works on setup in their branches
dev-frontend: "Setup React + Vite + Tailwind"
dev-backend: "Setup Express + SQLite"
dev-ai-ml: "Research OCR libraries"
dev-integration: "Setup CORS and API base URL"
```

**Day 3-5:**
```bash
# Dashboard 1 development
dev-frontend: "Add document upload UI"
dev-backend: "Create upload API endpoint"
dev-ai-ml: "Implement OCR extraction"
dev-integration: "Connect upload to OCR"
# → PR to main when complete
```

**Day 6-8:**
```bash
# Dashboard 2 development
dev-frontend: "Add certificate search UI"
dev-backend: "Create search API"
dev-ai-ml: "Enhance search with fuzzy matching"
dev-integration: "Test search flow"
# → PR to main when complete
```

---

## Quick Setup Script

Save this as `setup_branches.sh`:

```bash
#!/bin/bash

echo "🚀 Setting up branches for AI Citizen Services Platform"

# Make sure we're in main
git checkout main

# Create branches
echo "Creating dev-frontend branch..."
git checkout -b dev-frontend
git push -u origin dev-frontend

echo "Creating dev-backend branch..."
git checkout main
git checkout -b dev-backend
git push -u origin dev-backend

echo "Creating dev-ai-ml branch..."
git checkout main
git checkout -b dev-ai-ml
git push -u origin dev-ai-ml

echo "Creating dev-integration branch..."
git checkout main
git checkout -b dev-integration
git push -u origin dev-integration

# Return to main
git checkout main

echo "✅ All branches created successfully!"
echo ""
echo "Branches:"
git branch -a

echo ""
echo "✅ Done! Team members can now clone and work on their branches."
```

---

## Ready to Push to GitHub! 🚀

**Current Status:**
- ✅ Git initialized
- ✅ .gitignore configured
- ✅ All documentation ready
- ⏳ Ready for first commit

**Next: Run these commands in your terminal (Git Bash):**

```bash
# In C:\5-PBL directory
git add .
git commit -m "Initial commit: Complete project documentation and setup"

# Create repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/REPO_NAME.git
git push -u origin main

# Then create 4 branches
bash setup_branches.sh
```

---

**Current Time:** November 30, 2026, 11:28 PM (IST)  
**Ready when you are!** 🎉
