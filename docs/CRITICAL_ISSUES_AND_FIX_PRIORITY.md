# KAAM-SETU — Critical Issues & Fix Priority

**Date:** 2026-12-06

---

## Top 5 Issues Identified

1. **[P0 — Blocker for Live AI Demo] Invalid `GEMINI_API_KEY` in `backend/.env`**
   - **Evidence:** `tests/ai_integration.test.ts` > `Real Gemini Provider Connectivity` failed (`res.body.ok === false`).
   - **Impact:** All AI features (NL search, photo-to-job, worker assistant) fall back to deterministic mode.
   - **Fix:** Replace `GEMINI_API_KEY` in `backend/.env` with a valid Google AI Studio `AIza...` key and re-run `npm test`.

2. **[P1 — Demo Readiness] Seeded Open Jobs & Coordinates**
   - **Evidence:** Fresh DBs or unseeded job tables show `0 open job(s)` on `FindJobsPage`, and workers without `latitude`/`longitude` cannot show `distanceKm` badges.
   - **Fix:** Ensure `prisma/seed.ts` includes sample open jobs and sample `latitude`/`longitude` coordinates for demo cities.

3. **[P2 — Testing Gap] No Automated Frontend / Mobile E2E Tests**
   - **Evidence:** Only `tsc && vite build` runs on `frontend/`; no Playwright/Vitest UI tests exist.
   - **Fix:** Add Playwright smoke tests for Worker, Customer, and Admin flows at desktop and mobile viewports.

4. **[P3 — Accessibility] Partial Hindi/Telugu Coverage on Secondary Forms**
   - **Evidence:** `translations.ts` covers navigation, search, and core labels in `en`/`hi`/`te`, while secondary forms remain English-only.
   - **Fix:** Gradually move remaining form labels into `translations.ts`.

5. **[P4 — UX Enhancement] No Interactive Map View on `FindWorkersPage`**
   - **Evidence:** `FindWorkersPage` supports `"Use My Location"` + `Nearest First` sort + `distanceKm` badges, without a Leaflet map toggle.
   - **Fix:** Add an optional Leaflet map toggle using `WorkerSummary` coordinates if needed post-hackathon.

---

## Top 3 Highest-Priority Improvements for Next Phase
1. **Configure a valid `AIza...` Gemini API key** so `ai_integration.test.ts` passes `53/53` and live Gemini Vision/Text works in the demo.
2. **Run/expand `prisma/seed.ts`** with realistic open jobs and worker coordinates so `FindJobsPage` and `Nearest First` search shine immediately.
3. **Add Playwright E2E smoke tests** covering login, job application, and mobile responsiveness.
