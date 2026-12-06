# KAAM-SETU — Find Workers API Root Cause

**Date:** 2026-12-06

## Root Cause
- **Classification:** **A. Backend was unavailable** (port `4000` was stopped while `frontend` on port `5173` was running).
- **Symptom:** `FindWorkersPage.tsx` called `GET /api/v1/workers/search`, Vite's dev proxy failed to reach `localhost:4000`, and the UI displayed `Request failed` / `Showing 0 worker(s)`.
- **Fix Applied:**
  1. Restarted the backend dev server on port `4000` (`task-1042`).
  2. Verified `dev.db` is seeded (`npm run prisma:seed`) with sample workers and open jobs.
  3. Verified `tests/phase8_enhancements.test.ts` (`4/4` passed) against `GET /api/v1/workers/search`.
