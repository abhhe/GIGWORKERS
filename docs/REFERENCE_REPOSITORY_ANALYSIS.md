# KAAM-SETU — Reference Repository Analysis

**Analysis Date:** 2026-12-06  
**Scope:** Read-only architectural comparison of KAAM-SETU against RozgaarSetu and WorkLink Smart Marketplace.

---

## 1. Existing KAAM-SETU Architecture Snapshot

KAAM-SETU is a full-stack TypeScript platform (`backend/` + `frontend/`):
- **Backend:** Express 4 (`backend/src/app.ts`), Prisma 6.5 + SQLite (`backend/prisma/schema.prisma`), Zod validation (`zod`), JWT + `bcryptjs` auth + `RevokedToken` logout revocation, `helmet`, `cors`, `express-rate-limit`, `multer` with magic-byte upload validation (`backend/src/utils/uploadSecurity.ts`), `qrcode`, and Vitest + Supertest (`8` test suites, `49` tests).
- **Frontend:** React 19 + Vite 6 + TypeScript + Tailwind CSS v4 (`frontend/package.json`), React Router v7 with lazy-loaded role-protected routes (`frontend/src/App.tsx`), `lucide-react`, `qrcode.react`, `LanguageContext` (`en` | `hi`), and `VoiceInputButton` (Web Speech API).
- **Implemented Core Domains:**
  - **Worker Identity & QR Profiles:** Unique `workerCode` (`KS-W-...`), `DigitalIdCardPage.tsx` with QR code, `PublicWorkerProfilePage.tsx`, privacy controls (`showPhonePublicly`, `showEmailPublicly`, `publicLocationLevel`), and `KaamScore` (`0–100` with breakdown).
  - **Portfolios:** `PortfolioProject` + `ProjectMedia` (`BEFORE`, `AFTER`, `GENERAL` stages; images `JPEG`/`PNG`/`WebP` + videos `MP4`/`WebM` up to 15 MB with magic-byte verification) + AI-assisted portfolio description drafting (`POST /api/v1/ai/portfolio-description`).
  - **Worker Discovery:** `GET /api/v1/workers/search` (`workerDiscovery.routes.ts`) with profession, skill, state/district/city/area, experience, availability, employment type, verified-only, portfolio, rating filters, and side-by-side worker comparison (`POST /api/v1/workers/compare`, up to 3 workers).
  - **Job Posting, Applications & Lifecycle:** `Job` -> `JobApplication` (with explainable `matchScore` & `matchExplanation`) -> `JobAssignment` (supports multi-worker jobs) -> `JobCompletion` -> per-assignment `Review` -> `Complaint` / `Dispute`. Full `JobStatusHistory` and `ApplicationStatusHistory`.
  - **Matching & AI:** 7-factor explainable scoring in `backend/src/services/matching.service.ts` (`skill`, `location`, `experience`, `availability`, `reputation`, `workType`, `budget`). Gemini REST integration with deterministic fallback (`backend/src/services/ai.service.ts`) powering NL search parsing, voice-to-profile parsing, portfolio drafting, job description drafting, and Worker Assistant.
  - **Skill Assessment:** `GET /api/v1/skills/assessment` & `POST /api/v1/skills/assessment/submit` (`SkillAssessmentPage.tsx`).
  - **Notifications & Admin:** In-app `Notification` model + `NotificationsPage.tsx`, admin verification review (`VerificationRequest`), content moderation (`isHidden`), user management, complaint resolution, and `AuditLog`.

---

## 2. Reference 1: RozgaarSetu (`https://github.com/codehb01/rozgaarsetu`)

### License & IP Status
- **License:** **MIT License** (`LICENSE` file in repository root, Copyright (c) 2024 RozgaarSetu Contributors).
- **Reuse Permissibility:** **Permitted** (code patterns and compatible utility logic may be reused with MIT attribution).

### Technical Stack
- Next.js 15.5.9 (App Router), React 19, Clerk (`@clerk/nextjs`), PostgreSQL + Prisma 6.15.0, TanStack React Query v5, Zod v4, Cloudinary, Leaflet `1.9.4` + OpenStreetMap Nominatim, Razorpay.

### Observed Implementations & Reusable Patterns
1. **OpenStreetMap Nominatim Geocoding & Autocomplete (`lib/geocoding.ts`, `components/ui/openstreetmap-input.tsx`, `hooks/use-location.ts`):**
   - Server-side proxy to Nominatim `/search` and `/reverse` with `User-Agent` header, 10-minute in-memory TTL cache (`SEARCH_CACHE`, `REVERSE_CACHE`), and 1 req/sec per-endpoint throttling.
   - Accessible `combobox` input (`300ms` debounce, `AbortController`, keyboard navigation) and browser geolocation hook (`navigator.geolocation.getCurrentPosition`).
2. **Coordinate-Based Distance & Map Discovery (`lib/location.ts`, `lib/services/worker-service.ts`, `components/ui/map-preview.tsx`):**
   - `WorkerProfile` stores `latitude` and `longitude` (`Float?`).
   - `distanceKm()` computes Haversine distance (`R = 6371` km).
   - `MapPreview` renders interactive Leaflet pins color-coded by profession with hover popups and card synchronization.
   - *Note:* `searchWorkers` sort options `rating` and `experience` in UI are not actually implemented in `worker-service.ts`, and `workers/[slug]/page.tsx` omits `previousWorks`.
3. **GPS + Photo Proof-of-Start (`prisma/schema.prisma`, `app/(main)/worker/job/page.tsx`, `app/api/jobs/[id]/route.ts`):**
   - Starting a job (`ACCEPTED -> IN_PROGRESS`) requires `startProofPhoto` plus `startProofGpsLat` and `startProofGpsLng` within valid coordinate bounds.
4. **Worker Earnings Analytics (`app/(main)/worker/earnings/page.tsx`, `lib/services/worker-service.ts`):**
   - Aggregates `COMPLETED` jobs into total earnings, current month vs. last month comparison (`monthlyChange %`), and per-job history.
5. **Pure Access-Guard Modules (`lib/access/*`):**
   - Separates state-transition and ownership checks (`canCreateJob`, `canStartJob`, `canCancelJob`, `canCreateReview`) from route handlers.
6. **Payments & Auth (`lib/razorpay-service.ts`, Clerk):**
   - *Incompatible/Unnecessary for KAAM-SETU:* Clerk replaces self-hosted JWT/Phone/Email auth, and Razorpay checkout couples job completion to online payment.

---

## 3. Reference 2: WorkLink (`https://github.com/KhadirShaikL21/worklink-smart-marketplace`)

### License & IP Status
- **License:** **NO LICENSE FILE FOUND** (`LICENSE`, `LICENSE.md`, `LICENSE.txt` do not exist; `package.json`, `client/package.json`, `server/package.json` all specify `"private": true` with no `"license"` field). Although `README.md` shows an MIT badge linking to a missing `LICENSE` file, legally this is **All Rights Reserved**.
- **Reuse Permissibility:** **Do NOT copy any code from WorkLink.** Only high-level architectural and UX concepts may be used as inspiration for original KAAM-SETU implementations.

### Technical Stack
- Monorepo (`client/` + `server/`): React 18 + Vite 5 + Tailwind v4 + `i18next` + `react-leaflet` + `socket.io-client` + `simple-peer`; Express 4 + MongoDB/Mongoose + Socket.io + `@google/generative-ai` + `munkres-js` + Stripe + Cloudinary.

### Observed Implementations & Architectural Patterns
1. **Trilingual Vernacular Accessibility (`client/src/i18n.js`, `client/src/locales/{en,hi,te}.json`):**
   - Supports English (`en`), Hindi (`hi`), and Telugu (`te`) with blue-collar vernacular terms (`plumber`, `electrician`, `mason`, `dailyWage`, `urgent`) and localized Help Center FAQs.
   - *Note:* Locale JSON files have duplicate keys (`home`, `findWork`, `profile`) in the reference repo.
2. **Voice-First + Text-to-Speech (TTS) Read-Aloud (`client/src/pages/Assistant.jsx`, `HelpCenter.jsx`, `AssistantWidget.jsx`):**
   - Uses `SpeechRecognition` with explicit `en-IN` / `hi-IN` / `te-IN` language selection on `Assistant.jsx`.
   - Uses `window.speechSynthesis` (`SpeechSynthesisUtterance`) with voice matching (`hi-IN`, `te-IN`, `en-US`) to read assistant replies and FAQ answers aloud—critical for workers with low reading literacy.
   - `Chat.jsx` records audio voice notes via `MediaRecorder` (`audio/webm`) with a `<canvas>` frequency visualizer.
3. **Gemini Multimodal Defect/Site Photo Analysis & Model Failover (`server/services/gemini.js`, `server/config/aiPrompts.js`):**
   - `analyzeDefectImage()` accepts an uploaded photo (`inlineData` base64) and extracts structured job details (`title`, `category`, `urgency`, `skills_required`, `budget_min`, `budget_max`, `hours_estimate`).
   - `generateWithFallback()` cascades across `['gemini-2.0-flash', 'gemini-2.5-flash', ...]` when a model returns 404 or 429.
   - *Note:* `server/routes/ai.js` omits `requireAuth` on `/chat`, so `req.user` is always `undefined` in `aiChat` (a bug to avoid).
4. **Cold-Start Boost & Multi-Factor Normalization (`server/services/matching.js`, `server/services/team.js`):**
   - Includes `coldStartScore` (`0.65` vs `1.0` when `completedJobs < 3`) so new workers are not permanently buried, plus `munkres-js` Hungarian team optimization (useful only for complex multi-role crew assignment).
5. **OTP Handshake & Live Geofenced Tracking (`server/services/realtime.js`, `client/src/components/JobTrackingMap.jsx`):**
   - Generates a 4-digit `startOtp` on job assignment; worker shares GPS via Socket.io (`update_location`), triggering a `worker_arriving` alert within `1.0 km`.
6. **Gamified Badges & Leaderboard (`server/services/gamification.js`):**
   - Awards milestone badges (`Rookie Rising`, `Verified Pro`, `Customer Favorite`, `Community Hero`) and reputation points (`GET /api/workers/leaderboard`).
   - *Note:* `gamification.js` checks `r.rating` while `Rating.js` stores `r.overall`, and `jobController.js` does not invoke gamification hooks.
