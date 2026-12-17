# ScholarEase implementation plan for guest discovery

**Status** Guest finder implemented locally. See [current catalogue coverage and limitations](ScholarEase.md). The checklist below is the original release plan. This plan covers the finder and its connection to the existing ScholarEase workspace. It supersedes the baseline assumptions in the older SCHOLARSHIP_PLAN.md for this feature.

## Release goal

A student can answer three questions, see relevant schemes and understand what remains uncertain without creating an account. Apply now opens authentication and resumes the selected scholarship. Students can still sign in directly. Submission remains on the provider portal.

**First working milestone** Demonstrate the entire journey with the existing Pragati and PM-USP CSSS entries, plus a clearly labelled SSP test fixture in the test environment. Expand catalogue coverage independently so missing notices do not delay testing.

## Student journey

| Screen | Interaction | Expected outcome |
|---|---|---|
| Find my scholarship | Start, browse all or sign in | No login wall or document request |
| 1. Education | School, PUC, diploma, UG, PG, research or other. Ask course, year and lateral entry only when relevant | Distinguish level from course and fresh entry from renewal |
| 2. Annual family income | Choose a band or skip. Offer exact rupees only when needed to resolve a threshold | No guessed midpoint or rounding |
| 3. Category | SC, ST, I, II-A, II-B, III-A, III-B, General, other or prefer not to say | Show preliminary matches immediately. Ask EWS and minority status separately |
| Refine matches | Ask relevant optional questions such as Karnataka domicile, gender, KEA quota, hostel seat, institution approval, board percentile, disability or special circumstances | Explain why each answer matters. Skipping leaves the rule unresolved |
| Results | Recommended, Karnataka, National and All. Edit answers, compare up to three or inspect exclusions | Cards explain matched conditions, unanswered questions, benefits, source and deadlines |
| Details | Review eligibility, documents, restrictions, verification timeline and official link | Apply now starts preparation. Closed schemes have no active apply button |
| Login or registration | Authenticate only when saving or preparing an application | Return to the chosen scheme, including for a new student |
| Preparation | Confirm any imported answers, review required documents, upload, extract, verify and recheck | Show changes to eligibility before opening the provider portal. Track external progress separately |

Use Back without losing unrelated answers. Reset dependent answers when education changes. Support keyboard navigation, visible progress, labelled inputs, mobile layouts and a clear start-over action. When no published schemes cover a level, say so and offer broader browsing. Do not tell a student that no scholarships exist.

## Catalogue and verification

Target 11 scheme families. Keep each application route and cycle separately identifiable. Display related routes together and never add mutually exclusive benefits.

| Family | Criteria to verify and model |
|---|---|
| Karnataka SSP SC/ST | Separate SC and ST windows and distinguish maintenance from fee reimbursement |
| Vidyasiri | Category-specific income thresholds and government hostel conditions |
| Minority merit and fee assistance | Community declaration, course, admission route, reimbursement caps and distinct programmes |
| SSP OBC | Category aliases, income and qualifying admission routes |
| Arya Vysya assistance | Exact scheme, administering body, community and financial conditions |
| Brahmin development assistance | Separate scheme, evidence requirements and application window |
| AICTE Pragati | Reuse existing degree and diploma records. Check entry year, lateral entry, institution and family limits |
| AICTE Saksham | Disability threshold, technical course, institution and entry route |
| AICTE Swanath | Alternative qualifying circumstances, evidence and institutional conditions |
| PM-USP CSSS | Reuse fresh and renewal records. Distinguish Class 12 board and stream percentile from a marks percentage |
| Post-Matric Scholarship for Students with Disabilities | Disability threshold, UDID, income and overlapping benefits |

Treat the supplied list as research input. For each route record the official notice, provider, cycle, application portal, last review date, benefit basis, eligibility rules, required documents and any incompatibilities. Track student closing, correction and institute verification dates separately in India time. Publish only reviewed, active records. Keep demos and incomplete drafts out of public results. Do not invent dates to satisfy the current Award schema. Recheck notices before release and after extensions.

## Matching decisions

- Offer non-overlapping rupee bands of up to 1 lakh, above 1 through 2.5 lakh, above 2.5 through 4.5 lakh, above 4.5 through 8 lakh, above 8 through 10 lakh and above 10 lakh. For an inclusive maximum, pass if the entire band qualifies, fail if the entire band exceeds it, otherwise ask for clarification. Apply the inverse for minimums.
- Normalize equivalent codes such as 2A and II-A. Never infer category, community, disability or family circumstances from names. Missing answers stay unknown. For alternative conditions one confirmed path suffices. Fail an alternative group only if every path fails.
- Evaluate each required condition as met, unmet or unknown. One definitive failure excludes the route from recommendations. Unknown conditions produce “Needs details”. If all pass, show “Potential match” until provider verification. Keep open, upcoming and closed status separate.
- Order open potential matches before unresolved ones. Within a group, surface relevant Karnataka SSP routes for Karnataka students, then earlier deadlines and comparable annual benefits. Use a stable ID tie-breaker. Show the reason for priority. A user-selected deadline or benefit sort may override this order within a group.
- For the first release, use priority labels instead of a probability of receiving money. If a number is needed, show “4 of 6 conditions confirmed”. Unknown conditions do not count as passed. A mandatory failure cannot be offset by a large benefit. Document readiness belongs to the signed-in tracker.
- Compare annual grants, monthly allowances and fee-dependent reimbursement separately. Request actual fees before estimating reimbursement. Flag overlapping awards only from documented restrictions. Distinguish applying from accepting an award.

**Example acceptance scenario** A first-year B.Tech student from Karnataka selects income up to ₹1 lakh and II-A. Show relevant reviewed routes, ask about quota and hostel only where relevant, and request missing Pragati criteria. A 92% SSLC mark must never pass a CSSS board-percentile check. If verified income later exceeds a scheme limit, explain which result changed. Test these examples against fixtures before enabling live records.

## Engineering work packages

| Order | Work and files | Completion check | Estimate |
|---|---|---|---|
| 1 | Capture current tests and add route fixtures. Extend backend/scholar_rules.py with optional level, jurisdiction, route, benefit and verification metadata. Keep existing IDs and defaults | Existing database and saved applications load without edits | 1 day |
| 2 | Build backend/scholar_finder.py with typed guest answers, band comparison, alternative conditions, explanations and ranking. Share rule primitives with evaluate() | Exact guest inputs and equivalent confirmed inputs produce the same rule outcomes | 2 days |
| 3 | Add a public finder router in backend/main.py. Reuse the catalogue access in backend/scholar_api.py with an explicit public response schema | Anonymous use returns only published catalogue fields. Private endpoints still require authentication | 1 day |
| 4 | Add Finder, EducationStep, IncomeStep, CategoryStep, Results and Compare under frontend/src/features/scholar/finder. Update frontend/src/App.jsx and reuse award display components | Guest reaches editable results after three steps on mobile and desktop | 2 days |
| 5 | Update frontend/src/pages/ScholarEase.jsx sign(), refresh() and selection flow. Reuse Profile, Documents and Awards. Keep the existing admin path | Both registration and login open the selected award. Confirmed data survives conflicts | 1–2 days |
| 6 | Extend backend/national_awards.py and add backend/karnataka_awards.py. Review official notices, model each route and publish through existing catalogue review | Each live route has evidence and boundary tests. Unverified records stay unpublished | 2–4 days, subject to notices |
| 7 | Add pytest, Vitest and Playwright cases and run the existing workflow in .github/workflows/scholarease.yml | All release checks below pass with a fresh database and an upgraded database | 1–2 days |

Estimated effort is 10–14 developer-days. Catalogue research can begin on day one. Start the browser handoff as soon as a single route works.

### Public contract and privacy

- GET /api/v1/ease/finder/catalogue returns public summaries and available filters. GET /api/v1/ease/finder/awards/{id} returns the current public details or 404.
- POST /api/v1/ease/finder/matches accepts a validated allowlist of optional answers. Return award ID, route, application status, eligibility label, priority reasons, matched and failed rule IDs, unresolved questions, source and dates. Return 422 for invalid bands or contradictory inputs. Use the existing backend clock for closing dates.
- Keep guest answers in memory in a shared React provider above the finder and auth screens. Do not put sensitive answers in URLs, storage, logs or analytics. Send answers in the request body only. Clear on reset, sign-out and inactivity. Explain that refresh clears answers. Allow only a validated public award ID in the route for recovery.
- Use the existing authenticated snapshot for private work. Do not expose admin drafts, profile values, uploads, application history or other students’ answers. Do not invoke OCR or Ollama for guest matching. Prevent stale responses from overwriting newer answers.

### Login handoff and compatibility

1. Keep /scholarship as the public entry, add /scholarship/apply/:awardId and /scholarship/workspace, and preserve /onboarding as a direct login route. Keep the workspace mounted across internal navigation where needed.
2. Remember the award ID and intent in memory. After login, fetch a fresh snapshot, validate the award and select it before the existing onboarding redirect. Route admins to Catalogue. If removed or closed, explain the change and offer current alternatives.
3. Ask before copying exact answers to the profile. Never convert an income range into a rupee figure. Keep scheme-specific answers in the corresponding work record. Never overwrite verified fields on login. Compare discrepancies during document review and recompute after confirmation.
4. Preserve the current Income storage key and combined income and caste checklist behaviour. Request only missing documents. Keep existing drafts, account isolation and revision checks.
5. Startup currently uses INSERT OR IGNORE. Add new IDs safely and update existing records through reviewed, version-aware publication. Never silently replace administrator edits. Do not change existing IDs referenced by saved applications.

## Release checklist

- [ ] Unit tests cover each income boundary and ₹1 above, missing answers, category aliases, fresh versus renewal, alternative conditions, percentile versus percentage, deadline transitions and tie-breaking.
- [ ] API tests prove guests cannot retrieve private snapshots, inactive awards, unpublished records or demos. No guest records persist. Test invalid award IDs and unavailable services.
- [ ] React tests cover skip, back, edit, reset, changing course, no results, comparison and failed login retry. Verify that no sensitive answers enter browser storage or URLs.
- [ ] Browser tests cover guest to registration to selected award, returning student login, verified-income conflict, closed award during login, direct admin login and existing combined-certificate review.
- [ ] Update frontend/e2e/student.spec.js so existing login-first journeys use the direct workspace route. Add a separate finder journey that starts at /scholarship.
- [ ] Run backend pytest and Ruff, frontend lint, coverage, production build and Playwright. Review narrow screens and keyboard focus manually.
- [ ] Enable the finder behind a route flag for rollout. Restore the existing workspace entry if the handoff fails, leaving saved records intact.
