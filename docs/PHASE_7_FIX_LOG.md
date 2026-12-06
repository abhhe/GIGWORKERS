# KAAM-SETU — Phase 7 Fix Log

| Issue ID | Fix Implemented | Files Modified | Verification |
| :--- | :--- | :--- | :--- |
| **ISSUE-001** | Added `isHidden: false` filters on `PortfolioProject` and `Review` across public profile, reviews, portfolio, search, compare, matching, and `recomputeWorkerKaamScore`. | `backend/src/routes/worker.routes.ts`, `workerDiscovery.routes.ts`, `matching.routes.ts`, `services/profileCompletion.service.ts` | Verified by `tests/phase7_e2e_regression.test.ts` |
| **ISSUE-002** | Converted route imports in `App.tsx` to `React.lazy` + `Suspense`. | `frontend/src/App.tsx` | `npm run build` main JS chunk reduced from `516.79 kB` to `290.16 kB` |
| **ISSUE-004** | Added `aiRateLimiter` (`express-rate-limit`) to `/api/v1/ai/*`. | `backend/src/routes/ai.routes.ts` | Verified by `npm run typecheck` & `tests/phase5.test.ts` |
| **ISSUE-005** | Added `aria-label` on icon buttons and `role="alert"` / `aria-live="polite"` on error banners. | `frontend/src/components/WorkerCard.tsx`, `FindWorkersPage.tsx`, `LoginPage.tsx`, `App.tsx` | Verified by `tsc && vite build` |
| **ISSUE-007** | Added `take: 200` safety cap on search `findMany` queries. | `backend/src/routes/workerDiscovery.routes.ts`, `job.routes.ts` | Verified by `tests/phase3.test.ts` & `tests/phase4.test.ts` |
