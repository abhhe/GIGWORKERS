# KAAM-SETU — Feature Improvement & Compatibility Matrix

**Date:** 2026-12-06  
**Classifications Used:**
1. `Already implemented and working`
2. `Implemented but needs improvement`
3. `Missing and valuable`
4. `Incompatible with the current architecture`
5. `Unnecessary for this hackathon`

---

## 1. Compatibility & Classification Matrix

| # | Feature / Pattern | Source Repo | License Status | Classification | Existing KAAM-SETU Implementation | Proposed Action |
| :- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Text-to-Speech (TTS) Read-Aloud + Full EN/HI/TE Localization** | WorkLink (`HelpCenter.jsx`, `AssistantWidget.jsx`, `locales/*.json`) | No LICENSE (Concept Only — Original Code) | **2. Implemented but needs improvement** | `LanguageContext.tsx` & `translations.ts` cover 17 UI keys in `en`/`hi`; `VoiceInputButton.tsx` handles STT only. | Expand `translations.ts` across all worker/job pages, add Telugu (`te`), and build a reusable `ReadAloudButton` using `window.speechSynthesis`. |
| 2 | **AI Defect / Site Photo-to-Job Assistant** | WorkLink (`gemini.js:analyzeDefectImage`) | No LICENSE (Concept Only — Original Code) | **3. Missing and valuable** | `PostJobPage.tsx` has text-based AI Job Description Assistant (`POST /api/v1/ai/job-description`). | Add optional photo upload in `PostJobPage.tsx` -> `POST /api/v1/ai/analyze-issue` (Gemini Vision + safe fallback) to pre-fill category, skills, urgency, and budget. |
| 3 | **Geocoded Location Search, Haversine Distance & Map View** | RozgaarSetu (`lib/geocoding.ts`, `lib/location.ts`, `openstreetmap-input.tsx`, `map-preview.tsx`) | MIT (Reusable with attribution) | **2. Implemented but needs improvement** | String-based `state`/`district`/`city`/`area` filters + `serviceRadiusKm` field, no lat/lng or map. | Add optional `latitude`/`longitude` to `WorkerProfile` & `Job`, Nominatim autocomplete + cached proxy, Haversine distance sorting, and Leaflet map toggle on `FindWorkersPage`. |
| 4 | **Worker Earnings & Track-Record Dashboard** | RozgaarSetu (`worker/earnings/page.tsx`, `getWorkerEarningsStats`) | MIT (Reusable with attribution) | **3. Missing and valuable** | `WorkerDashboardPage.tsx` tracks completed jobs & applications, but lacks financial/rate earnings summary. | Aggregate `agreedRate` / job budget across `JobAssignment` (`COMPLETED`) into monthly earnings, % trend, and job-by-job ledger. |
| 5 | **Job Start OTP Handshake & On-Site Proof** | WorkLink (`startOtp`) + RozgaarSetu (`startProofPhoto`) | Concept + MIT | **3. Missing and valuable** | `Job` transitions `NOT_STARTED -> IN_PROGRESS -> COMPLETION_REQUESTED -> COMPLETED` without on-site verification. | Add optional 4-digit start OTP / check-in photo on `JobAssignment` / `Job` to build homeowner & contractor trust before work begins. |
| 6 | **Gemini Multi-Model Fallback Chain** | WorkLink (`gemini.js:MODELS_TO_TRY`) | No LICENSE (Concept Only — Original Code) | **2. Implemented but needs improvement** | `ai.service.ts` calls a single `env.AI_MODEL` (`gemini-2.0-flash`) before falling back to deterministic mode. | Support an ordered model fallback list (`gemini-2.0-flash`, `gemini-2.5-flash`, `gemini-1.5-flash`) on 404/429 before deterministic fallback. |
| 7 | **Fairness / Cold-Start Boost in Worker Matching** | WorkLink (`matching.js:coldStartScore`) | No LICENSE (Concept Only — Original Code) | **2. Implemented but needs improvement** | `matching.service.ts` gives 0/10 reputation points to workers with 0 reviews, disadvantaging new workers. | Award a baseline cold-start fairness boost (e.g., `5/10` reputation points if `completedJobs < 3 && isVerified` or complete profile) so new skilled workers appear in results. |
| 8 | **Milestone Badges & Trust Tiers** | WorkLink (`gamification.js`) | No LICENSE (Concept Only — Original Code) | **2. Implemented but needs improvement** | `KaamScore` (`0–100`) and `VerificationBadge` (`VERIFIED`) exist, plus Skill Quiz (`SkillAssessmentPage.tsx`). | Surface earned milestone badges (`Profile Complete`, `Skill Quiz Passed`, `First Job Completed`, `5-Star Streak`) on `DigitalIdCardPage` & `PublicWorkerProfilePage`. |
| 9 | **QR Digital Worker ID & Public Profile** | RozgaarSetu (`workers/[slug]`) | MIT | **1. Already implemented and working** | `DigitalIdCardPage.tsx` (`KS-W-...` + QR), `PublicWorkerProfilePage.tsx`, privacy toggles. | Keep as-is; KAAM-SETU's implementation is already superior (includes QR, privacy controls, and portfolio). |
| 10 | **Portfolio Media Upload & Before/After Showcase** | RozgaarSetu (`PreviousWork`) | MIT | **1. Already implemented and working** | `PortfolioProject` + `ProjectMedia` (`BEFORE`/`AFTER`/`GENERAL`, images + MP4/WebM with magic-byte validation). | Keep as-is; KAAM-SETU already supports video + stage tags + magic-byte security. |
| 11 | **Voice-to-Profile & Voice Input** | WorkLink (`Assistant.jsx`) | No LICENSE | **1. Already implemented and working** | `VoiceInputButton.tsx` (EN/HI) + `POST /api/v1/ai/voice-profile` + consent prompt. | Enhance with `te-IN` option and TTS read-back (covered in Item #1). |
| 12 | **Job Lifecycle, Multi-Worker Assignment & Reviews** | RozgaarSetu & WorkLink | MIT / No LICENSE | **1. Already implemented and working** | Full `Job` -> `JobApplication` -> `JobAssignment` -> `JobCompletion` -> per-assignment `Review` + `JobStatusHistory`. | Keep as-is (optional OTP/check-in proof covered in Item #5). |
| 13 | **Clerk Auth / MongoDB / Next.js App Router** | RozgaarSetu (Clerk, Next.js) & WorkLink (MongoDB) | MIT / No LICENSE | **4. Incompatible with the current architecture** | Self-hosted JWT + `bcryptjs` + Prisma + SQLite + Express + React/Vite. | **Do not adopt.** Replacing auth or DB violates architecture constraints and adds zero hackathon value. |
| 14 | **Razorpay / Stripe Checkout Coupling** | RozgaarSetu (Razorpay) & WorkLink (Stripe) | MIT / No LICENSE | **5. Unnecessary for this hackathon** | Informal local wage agreements (`budgetMin`/`budgetMax`, `agreedRate`) work offline/UPI in India. | **Skip.** Payment gateway KYC/webhooks add friction without solving the core digital-identity & discovery problem. |
| 15 | **WebRTC Video Calling & Live Socket.io GPS Streaming** | WorkLink (`VideoCall.jsx`, `realtime.js`) | No LICENSE | **5. Unnecessary for this hackathon** | In-app Enquiries, Notifications, and Contact Preferences handle customer-worker coordination cleanly. | **Skip.** Heavy infra (`simple-peer`, TURN/STUN, persistent sockets) is fragile in live demos and unnecessary for local hiring. |
| 16 | **Hungarian (`munkres-js`) Crew Optimizer** | WorkLink (`team.js`) | No LICENSE | **5. Unnecessary for this hackathon** | Multi-worker jobs already support `workersRequired` and per-worker `JobAssignment`. | **Skip.** Over-engineered for typical 1–3 worker local jobs. |

---

## 2. Detailed Specifications for Actionable Improvements (Items 1–8)

### Improvement 1: Voice-First Accessibility — TTS Read-Aloud & Full EN/HI/TE Localization
- **Source:** WorkLink (`HelpCenter.jsx`, `AssistantWidget.jsx`, `locales/{en,hi,te}.json`) — *original implementation only*.
- **Existing KAAM-SETU:** `frontend/src/i18n/translations.ts` (17 keys, `en`/`hi`), `VoiceInputButton.tsx` (`en-IN`/`hi-IN` STT).
- **Proposed Improvement:** Add Telugu (`te`) to `AppLanguage`, expand `translations.ts` to cover navigation, Find Jobs, Find Workers, Worker Dashboard, and Digital ID labels, add `te-IN` to `VoiceInputButton.tsx`, and create `ReadAloudButton.tsx` (`window.speechSynthesis`) for job descriptions, Worker Assistant replies, and Digital ID summaries.
- **Files Likely to Change:** `frontend/src/i18n/translations.ts`, `frontend/src/context/LanguageContext.tsx`, `frontend/src/components/VoiceInputButton.tsx`, `frontend/src/components/ReadAloudButton.tsx` (new), `frontend/src/components/Navbar.tsx`, `frontend/src/pages/FindJobsPage.tsx`, `frontend/src/pages/worker/WorkerDashboardPage.tsx`.
- **Dependencies / Concerns:** Zero new npm dependencies (uses browser Web Speech Synthesis API); gracefully hides/disables if `speechSynthesis` is unavailable.
- **Expected Hackathon Value:** **Very High** — directly serves semi-literate/vernacular informal workers (Hindi & Telugu).
- **Testing Requirements:** Frontend `npm run typecheck && npm run build`; manual browser verification of EN/HI/TE switching and `ReadAloudButton` fallback when voices are unavailable.

### Improvement 2: AI Site-Photo Defect-to-Job Assistant
- **Source:** WorkLink (`server/services/gemini.js:analyzeDefectImage`) — *original implementation only*.
- **Existing KAAM-SETU:** `backend/src/routes/ai.routes.ts` (`/job-description`), `frontend/src/pages/customer/PostJobPage.tsx`.
- **Proposed Improvement:** Allow customers on `PostJobPage.tsx` to upload a photo of a repair/construction issue (e.g., leaking pipe, exposed wiring) to `POST /api/v1/ai/analyze-issue` (using `multer` memory buffer + magic-byte check) which calls Gemini Vision (with deterministic fallback) to pre-fill `title`, `tradeCategory`, `urgency`, `requiredSkills`, `budgetMin`/`budgetMax`, and `description`.
- **Files Likely to Change:** `backend/src/services/ai.service.ts`, `backend/src/routes/ai.routes.ts`, `frontend/src/pages/customer/PostJobPage.tsx`.
- **Dependencies / Concerns:** Reuses existing `multer` + `uploadSecurity.ts` image validation; requires valid `GEMINI_API_KEY` for live vision (graceful fallback message if unavailable).
- **Expected Hackathon Value:** **Very High** — standout "Build with AI" hackathon demo moment for non-technical homeowners.
- **Testing Requirements:** Vitest tests in `backend/tests/ai_integration.test.ts` verifying RBAC (`CUSTOMER` only), file size/MIME rejection, mocked Gemini Vision JSON parsing, and fallback behavior.

### Improvement 3: Geocoded Location Search, Haversine Distance & Interactive Map View
- **Source:** RozgaarSetu (`lib/geocoding.ts`, `lib/location.ts`, `components/ui/openstreetmap-input.tsx`, `components/ui/map-preview.tsx`) — *MIT License*.
- **Existing KAAM-SETU:** String-based `city`/`area`/`district`/`state` filtering in `backend/src/routes/workerDiscovery.routes.ts` and `backend/src/services/matching.service.ts`.
- **Proposed Improvement:** Add optional `latitude` and `longitude` (`Float?`) to `WorkerProfile` and `Job`, add `/api/v1/location/geocode` and `/api/v1/location/reverse` proxies with 10-min cache + 1 req/sec Nominatim throttle, add Haversine `distanceKm` calculation to `matching.service.ts` and `workerDiscovery.routes.ts` (`sort=nearest`), and add a List/Map toggle (`leaflet`) on `FindWorkersPage.tsx`.
- **Files Likely to Change:** `backend/prisma/schema.prisma`, `backend/src/routes/location.routes.ts` (new), `backend/src/services/matching.service.ts`, `backend/src/routes/workerDiscovery.routes.ts`, `frontend/src/pages/FindWorkersPage.tsx`, `frontend/src/components/LocationAutocomplete.tsx` (new), `frontend/src/components/WorkersMapView.tsx` (new).
- **Dependencies / Concerns:** Adds `leaflet` + `@types/leaflet` on frontend; Nominatim public API has a strict 1 req/sec rate limit (mitigated by server-side throttle + cache). SQLite has no PostGIS, so distance filtering runs in TypeScript after bounding/city pre-filter (fast for hackathon scale).
- **Expected Hackathon Value:** **High** — turns text-only city matching into real hyperlocal radius discovery.
- **Testing Requirements:** Vitest unit tests for Haversine distance & `nearest` sort; Prisma migration check; frontend build.

### Improvement 4: Worker Earnings & Work History Ledger
- **Source:** RozgaarSetu (`app/(main)/worker/earnings/page.tsx`, `lib/services/worker-service.ts`) — *MIT License*.
- **Existing KAAM-SETU:** `JobAssignment` (`agreedRate`, `status: COMPLETED`) and `WorkerDashboardPage.tsx`.
- **Proposed Improvement:** Add `GET /api/v1/workers/me/earnings` summarizing total verified earnings from completed assignments, current-month vs. previous-month delta, and a clean ledger table on `WorkerDashboardPage.tsx` (or `/worker/earnings`).
- **Files Likely to Change:** `backend/src/routes/worker.routes.ts`, `frontend/src/pages/worker/WorkerDashboardPage.tsx`, `frontend/src/types/index.ts`.
- **Dependencies / Concerns:** None; uses existing `JobAssignment.agreedRate` and `Job.budgetMax` fallback.
- **Expected Hackathon Value:** **High** — gives workers tangible proof of income history for financial inclusion / credibility.
- **Testing Requirements:** Vitest integration test for earnings aggregation across `COMPLETED` vs `ACTIVE` assignments.

### Improvement 5: Job Start OTP Handshake & Check-In Proof
- **Source:** WorkLink (`startOtp`) + RozgaarSetu (`startProofPhoto`) — *Concept + MIT*.
- **Existing KAAM-SETU:** `Job.workStatus` (`NOT_STARTED -> IN_PROGRESS -> COMPLETION_REQUESTED -> COMPLETED`) in `backend/src/routes/job.routes.ts`.
- **Proposed Improvement:** Generate a 4-digit `startOtp` on `JobAssignment` creation (visible to the customer); allow the worker to enter `startOtp` (and optionally attach an arrival photo) when marking work `IN_PROGRESS` for high-trust on-site verification.
- **Files Likely to Change:** `backend/prisma/schema.prisma`, `backend/src/routes/job.routes.ts`, `frontend/src/pages/customer/CustomerHiringsPage.tsx`, `frontend/src/pages/worker/WorkerApplicationsPage.tsx`.
- **Dependencies / Concerns:** Keep OTP optional or auto-seeded for existing tests so `phase2`–`phase7` tests do not break.
- **Expected Hackathon Value:** **Medium-High** — strong real-world safety & trust story for home visits.
- **Testing Requirements:** Vitest tests in `backend/tests/phase4.test.ts` or new test verifying valid/invalid OTP transitions.

### Improvement 6: Gemini Multi-Model Fallback Chain
- **Source:** WorkLink (`server/services/gemini.js:MODELS_TO_TRY`) — *Concept Only*.
- **Existing KAAM-SETU:** `backend/src/services/ai.service.ts` (`callGeminiJson`).
- **Proposed Improvement:** Try an ordered list (`[env.AI_MODEL, 'gemini-2.5-flash', 'gemini-1.5-flash']`) on `404`/`429` before falling back to deterministic mode.
- **Files Likely to Change:** `backend/src/services/ai.service.ts`.
- **Dependencies / Concerns:** Must respect `AI_TIMEOUT_MS` budget so total request time stays bounded.
- **Expected Hackathon Value:** **Medium** — improves live demo resilience against Gemini rate limits.
- **Testing Requirements:** Unit test in `backend/tests/ai_integration.test.ts` mocking 429 on primary model and 200 on secondary model.

### Improvement 7: Cold-Start Fairness Boost in Worker Matching
- **Source:** WorkLink (`server/services/matching.js:coldStartScore`) — *Concept Only*.
- **Existing KAAM-SETU:** `backend/src/services/matching.service.ts` (reputation factor gives `0/10` when `reviewCount === 0`).
- **Proposed Improvement:** Grant a `5/10` baseline reputation score when `reviewCount === 0` and the worker has `verificationStatus === 'VERIFIED'` or at least 1 portfolio project, preventing new workers from being penalized before their first review.
- **Files Likely to Change:** `backend/src/services/matching.service.ts`.
- **Dependencies / Concerns:** Explain in `factors[].explanation` ("New verified/portfolio worker baseline") to preserve explainability.
- **Expected Hackathon Value:** **Medium-High** — directly addresses the Problem Statement's "digitally invisible skilled workers" challenge.
- **Testing Requirements:** Update/add unit test in `backend/tests/phase5.test.ts`.

### Improvement 8: Milestone Trust Badges on Digital Worker ID & Public Profile
- **Source:** WorkLink (`server/services/gamification.js`) — *Concept Only*.
- **Existing KAAM-SETU:** `KaamScore` (`backend/src/services/kaamScore.service.ts`), `DigitalIdCardPage.tsx`, `PublicWorkerProfilePage.tsx`.
- **Proposed Improvement:** Compute deterministic milestone badges from existing data (`Verified Identity`, `Portfolio Builder`, `Skill Quiz Certified`, `Top Rated 4.5+`, `10+ Jobs Completed`) and render them as compact trust pills on the Digital ID Card and Public Profile.
- **Files Likely to Change:** `backend/src/services/kaamScore.service.ts`, `backend/src/routes/worker.routes.ts`, `frontend/src/pages/worker/DigitalIdCardPage.tsx`, `frontend/src/pages/PublicWorkerProfilePage.tsx`.
- **Dependencies / Concerns:** Zero schema changes needed if computed dynamically from existing fields.
- **Expected Hackathon Value:** **Medium** — makes worker credibility instantly scannable for customers and judges.
- **Testing Requirements:** Vitest assertion on badge array in `worker` profile response + frontend build.
