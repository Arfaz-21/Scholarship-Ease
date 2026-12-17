# ScholarEase

Open /scholarship to start the guest finder. /scholarship/workspace and /onboarding open the existing login directly. /scholarship/apply/:awardId keeps only the public award identifier in the URL. Set VITE_SCHOLAR_FINDER=off and rebuild to restore the login-first entry. Restart the backend to seed newly added catalogue IDs. Existing records are preserved with INSERT OR IGNORE.

## Guest matching

Try UG, B.Tech / BE, year 1, up to ₹1 lakh and II-A. Refine domicile and gender, then open a card to answer its optional conditions. The category and band narrow the results. Missing information remains unknown. The finder orders open potential matches and category-specific SSP leads ahead of less certain results, then considers the share of conditions met, date and amount. A condition count is not a probability. Compare up to three routes. Apply now opens the private preparation workspace. A confirmed import fills empty fields only. The income band never becomes an exact profile value. After verifying documents, review conditions again before applying on the provider portal.

The FastAPI finder endpoints live under /api/v1/ease/finder. Public GET /catalogue and GET /awards/{id} return projected records. POST /matches evaluates optional answers without writing an account, application or document. POST /resume/{id} requires student authentication and the current revision. Guest answers are React memory only, cleared on refresh, leaving the finder, explicit reset, sign-out or 15 minutes of inactivity. Avoid logging request bodies in deployment.

## 2026–27 catalogue review

- [NSP listings](https://scholarships.gov.in/All-Scholarships) provide application and verification windows. Existing CSSS and Pragati routes retain their IDs. The degree routes for [Swanath](https://scholarships.gov.in/public/schemeGuidelines/AICTE/AICTE_3039_G.pdf) and [Saksham](https://scholarships.gov.in/public/schemeGuidelines/AICTE/AICTE_2012_G.pdf) and the [disability post-matric route](https://depwd.gov.in/en/scholarship-post-matric/) are additional entries. Variable amounts are described, never presented as guaranteed payouts.
- Karnataka entries are planning guidance. Dates are unset and must be checked on [SSP](https://ssp.postmatric.karnataka.gov.in/). See the [department handbook](https://cdn.s3waas.gov.in/s32ca65f58e35d9ad45bf7f3ae5cfd08f1/uploads/2026/06/17807349367043.pdf#page=22) and [state programme directory](https://negd.gov.in/isl/Directory/statedata/391). SC and ST maintenance guidance does not establish eligibility for a higher fee-only cap. Minority and Brahmin listings require programme-specific verification. The Arya Vysya [Arivu reference](https://kla.kar.nic.in/council/house/Paperlaid/147/79.pdf#page=92) describes a loan, excluded from recommended scholarships.
- To publish a dated route, review its notice, use a cycle-specific ID, set guidance to false, record dates and evidence, and review before admin publication. Deactivate superseded guidance. Updating seed code alone never overwrites existing catalogue data.

## Workspace
 The page owns navigation and session state. Components under frontend/src/features/scholar render documents, evidence, profile, awards and catalogue administration. The API client and session context live in session.js.

FastAPI mounts scholar_api.py at /api/v1/ease. It manages account sessions, encrypted records, document storage, revision checks and catalogue writes. scholar_snapshot.py builds student responses, scholar_rules.py evaluates awards, and scholar_review.py compares student names, dates of birth and gender. Differences are advisory. Review the original files and correct entries in Documents. No comparison automatically overwrites a profile or changes eligibility.

Discover offers Best match as an optional sort. It groups potential matches before uncertain, ineligible and closed awards. Within groups it prioritizes open applications, readiness, nearer deadlines and larger amounts. The topic search in Details uses the selected listing only. Verify dates and conditions with the provider.

## Reproduce the checks

Use Python 3.12, Node 22 and Tesseract with English data. From the repository root in PowerShell run the following in a development environment.

~~~powershell
Set-Location backend
python -m pip install -r requirements-dev.txt
python -m ruff check main.py scholar*.py benchmark_scholar.py test_review.py
python -m pytest -q --cov=scholar_api --cov=scholar_ai --cov=scholar_review --cov=scholar_snapshot --cov=scholar_extract --cov=scholar_rules --cov=scholar_layout
python benchmark_scholar.py --auto --variants 20
Set-Location ../frontend
npm ci
npm run lint
npm run coverage
npm run build
npx playwright install chromium --only-shell
npm run e2e
~~~

Frontend integration tests use Python on PATH to generate fictional award snapshots. Playwright starts a disposable API on 127.0.0.1 port 18080 and a preview on port 5175. Set CHROMIUM_PATH to a compatible browser executable to use an existing installation.

## Test scope

The local benchmark recognized 100 of 100 headings and matched 478 of 480 expected fields after adding a higher-resolution retry for incomplete bank scans. Both misses involved IFSC. The original run matched 477 fields. These are repeated variations on five synthetic English templates. Kannada tests exercise text labels only. Neither benchmark measures real-world accuracy. Review financial identifiers against the original.

The optional model adapter in scholar_ai.py validates structured output and rejects unexpected fields. The extractor checks suggested values against the supplied text. When the model cannot run, the app retains text extraction. On Windows an Ollama error reporting missing llama-server.exe indicates an incomplete runtime even if the model appears in ollama list.

## Run the local demonstration

Use Python 3.11 or later, Node 22 and Tesseract with English data on PATH. From the repository root use two PowerShell terminals. Install missing dependencies in your own development environment with `python -m pip install -r requirements.txt` inside backend and `npm install` inside frontend.

```powershell
Set-Location backend
$env:SCHOLAR_LOCAL = '1'
python main.py
```

```powershell
Set-Location frontend
npm.cmd run dev
```

Visit http://localhost:5173/scholarship or use the port Vite prints (5173–5175). The frontend uses http://localhost:8000/api/v1 unless VITE_API_BASE_URL is set. Local mode permits HTTP on loopback only. In a separate backend terminal with the same environment, run `python create_scholar_admin.py` to provision a new catalogue-only username. Public registration always creates students. There are no default credentials. Run `python -B -m unittest test_scholar -v` from backend for disposable synthetic tests.

Use a fictional student. Upload a high-contrast typed PNG under Previous year with separate lines reading "Name: Mira Example" and "Percentage: 85". Review both fields and explicitly confirm validity. Skip the remaining documents and enter a fictional date of birth and institution in Profile. Choose Include demos in Discover, then Campus award. Check Reviewed and save the form to validate. Preview and open Tracker. Check the report selector in Details. No portal receives the form. Save before navigation. Reloading requires login and restores saved server state.

## Configuration

The catalogue editor accepts JSON and shows the server-normalized record before publication. Use a unique lowercase ID for a new award. Each rule takes a profile field or age, an op of min, max or in, and a values array of strings. Rules are ANDed. Use in for alternatives. Amounts are INR. Dates are ISO calendar dates on the server. The deadline is inclusive. Empty rule lists apply to everyone. Conditional documents and form fields accept a single when rule based on verified profile data. Requirements can additionally constrain the bank name. Form key identifies a draft answer. Source identifies the flat verified profile field. Keep keys stable across revisions and review existing mappings when editing a live listing. See scholar_rules.py for all supported fields and types. Set active false to withdraw a listing. Never mark a sample as verified. Portal references in examples do not substantiate fictional awards.

## Data handling and release checks

- Synthetic use only. Local files and student JSON are Fernet encrypted in ~/.scholarease/private.sqlite. Local mode stores the development key alongside it. Protect both with OS permissions. For deployment set SCHOLAR_KEY to a managed Fernet key and SCHOLAR_HOME to private storage outside any web root. Disable SCHOLAR_LOCAL. Configure HTTPS, trusted proxy settings, request limits and exact production origins. Do not log headers, bodies, OCR output, original filenames or sensitive query strings. Old databases and uploads are untouched and must be separately secured and reviewed for authorized disposal. Do not re-enable anonymous routers.
- In-memory bearer credentials expire after one hour. Preview requests require current ownership and return page images. Original documents are sensitive even in preview. A deleted or replaced file removes profile values sourced from it. Independently entered drafts remain until account deletion. The account purge runs on startup and authentication after 180 days without sign-in. Audit events expire after 90 days. These are provisional demonstration choices. Review backup deletion, consent withdrawal, incident response and retention with the institution.
- OCR is synchronous, uses local Tesseract and embedded PDF text, with optional local Ollama assistance. All results require review. There is no certified document authenticity check. No external AI, portal submission or background alert delivery is configured. The app accepts one file per type. For production isolate untrusted file parsing, add scanning, managed secrets, hardened account recovery and MFA, durable jobs, multi-worker limits, scheduled cleanup, catalogue versioning and notification delivery. Validate with accessibility and load tests.
- Before any real student processing, obtain qualified review of lawful purpose, notices, age and guardian flows, rights, retention, security and applicable commencement dates under the [MeitY rules](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf). Review identity alternatives and applicable [UIDAI requirements](https://uidai.gov.in/en/aadhaar-act). Keep real Aadhaar processing disabled operationally pending review. The demo does not verify identities with UIDAI and cannot automatically distinguish real from fictional uploads.


## National screening for AY 2026-27

Discover defaults to real awards. Restart FastAPI to load the four records into existing and new catalogues. Startup preserves admin changes. Each application route has its own ID. Dates were read from [NSP](https://scholarships.gov.in/All-Scholarships) on 16 December 2026. These are reviewed snapshots. Check the student dates separately from verification deadlines before updating the catalogue through admin review. The API uses Indian calendar dates and treats the student deadline as inclusive. No student data goes to NSP.

Use a fictional first-year undergraduate with annual family income 450000. Check all conditions in PM-USP CSSS Fresh. Leave the merit-list question unanswered, then choose Yes, No and Unsure to see the different outcomes. An exam percentage never substitutes for the board merit list. CSSS renewal has separate annual exam and attendance confirmations. Pragati uses the income limit in the scheme specifications. Confirm current-year family income and admission status before relying on a result. Responses are student declarations. Use a new record ID for each new cycle. If an answer prompt changes, the student must answer the new wording.

The portal remains authoritative. Eligibility is independent of the sample document checklist and demonstration form. Live records cannot be marked application-ready from a partial checklist. State scholarships are linked for further verification. No sponsor or government status is fetched in the background.

## Local document intelligence

Start Ollama and install the local model with `ollama pull qwen2.5:1.5b`. The backend connects to 127.0.0.1 port 11434 only when the per-file AI box is checked. Without the service, deterministic extraction still works. Install eng.traineddata and kan.traineddata in ~/.scholarease/tessdata for bilingual OCR. Otherwise English is used. Auto detection checks headings and can ask the model about unrecognised documents. If it cannot identify the file, choose the type manually. Auto mode cannot replace existing files. Compare the result against the document before confirming. A matching text fragment can still be assigned to the wrong field. Keep synthetic-only testing in place.

## Reviewing extracted values

Choose a document type or use automatic detection. Check the suggested type before confirming. Selecting a field highlights a matching row when the source was located. Strong evidence means a labelled value matched embedded PDF text or a row where all Tesseract word scores were at least 85. This is a review hint, not a probability of correctness. The page and box are retained with the encrypted record. No full OCR transcript is retained. Previously saved files may lack source boxes. Extract again stages new suggestions for comparison. It uses the existing private upload and asks separately for local AI. Select a suggestion to copy it and confirm to save.

Identity is intended for Aadhaar or non-expiring ID. Select Passport for an identity document with expiry. The form only shows dates for types configured with validity. Use Income and caste for a combined Karnataka certificate. Review both fields before saving. A combined file can support both checklist items. For non-SC/ST categories the suggested last valid day precedes the fifth anniversary. Printed dates override suggestions. SC/ST caste proof is marked valid until cancelled and income requirements remain separate. Check the provider’s current requirements. Re-extract existing uploads and review the suggestions to apply new parsing rules. The optional document requirement properties issued_since (ISO date) and require_expiry (boolean) let a reviewed scholarship require a newer certificate or a printed expiry. Keep these unset unless supported by the provider. An absent expiry remains unconfirmed for applicable types. A printed expiry is inclusive. The warning period is 30 days.

SSLC and PUC or diploma use separate profile keys such as sslc_percentage, puc_percentage and puc_stream. Previous year uses percentage, cgpa and sgpa for current studies. Use the appropriate field in eligibility rules and form mappings. Existing school-sourced values are separated on account read and persisted on the next change. Manual percentages with unknown origin stay in the current profile and should be reviewed. One record per upload type is supported.

Run python -B benchmark_scholar.py from backend for generated clean English samples. Add --tilt for blurred three-degree rotations and the retry pipeline, or --ai --kind Income for an optional local-model check. These small, labelled fixtures measure exact field agreement for development. They do not establish accuracy on unfamiliar layouts, handwriting, Kannada scans or real identity documents.
