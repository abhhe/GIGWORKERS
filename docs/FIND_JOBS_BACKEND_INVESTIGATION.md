# KAAM-SETU — Find Jobs Backend & OpenAPI Investigation

## 1. Root Cause of "0 Open Jobs"
The Find Jobs page (`http://localhost:5173/jobs`) displays **0 open jobs** because **there are `0` rows in the `Job` table of `backend/prisma/dev.db`**.

Verified read-only SQLite counts in `backend/prisma/dev.db`:
- `Job`: `0`
- `JobSkill`: `0`
- `JobApplication`: `0`
- `User`: `6`
- `WorkerProfile`: `4`
- `CustomerProfile`: `1`

`backend/prisma/seed.ts` seeds sample accounts and skills, but **does not seed any sample `Job` records**. The empty state is **not** caused by missing backend endpoints, broken frontend integration, auth errors, filter bugs, or backend exceptions.

---

## 2. Existing Job-Related Endpoints (Implemented in Backend)
- **Job Discovery & CRUD (`backend/src/routes/job.routes.ts`):**
  - `GET /api/v1/jobs` (filters: `q`, `profession`, `skill`, `city`, `area`, `minBudget`, `maxExperience`, `workType`, `urgency`, `sort`, `page`, `limit`)
  - `GET /api/v1/jobs/:jobId`
  - `POST /api/v1/jobs` (`CUSTOMER`)
  - `PUT /api/v1/jobs/:jobId` (`CUSTOMER` owner)
  - `PATCH /api/v1/jobs/:jobId/status` (`CUSTOMER` owner)
  - `DELETE /api/v1/jobs/:jobId` (`CUSTOMER` owner, `DRAFT` only)
  - `POST /api/v1/jobs/:jobId/start`, `/completion-request`, `/completion-confirm`, `/dispute`, `/reviews`
- **Applications & Hiring (`backend/src/routes/application.routes.ts`, `worker.routes.ts`, `customer.routes.ts`):**
  - `POST /api/v1/jobs/:jobId/applications` (`WORKER`)
  - `GET /api/v1/jobs/:jobId/applications` (`CUSTOMER` owner)
  - `GET /api/v1/workers/me/applications` (`WORKER`)
  - `GET /api/v1/customers/me/jobs`, `GET /api/v1/customers/me/hirings` (`CUSTOMER`)
  - `GET /api/v1/applications/:applicationId`, `PATCH /api/v1/applications/:applicationId/withdraw`, `PATCH /api/v1/applications/:applicationId/status`, `POST /api/v1/applications/:applicationId/accept`

---

## 3. OpenAPI Specification Gap (`backend/src/routes/docs.routes.ts`)
`GET /api/v1/docs.json` currently lists only the 10 Phase 1 paths (`/health`, `/auth/*`, `/workers/me`, `/customers/me`, `/admin/stats`, `/admin/audit-logs`). **None of the Phase 2–6 endpoints (including `/jobs` and `/applications`) are included in `docs.routes.ts` yet.**

---

## 4. Frontend-to-Backend Execution Flow & Live Test
- `FindJobsPage.tsx` calls `GET /api/v1/jobs?sort=recent&page=1&limit=10` via Vite proxy -> `http://localhost:4000/api/v1/jobs`.
- **Live HTTP Probe Result:** `GET http://localhost:4000/api/v1/jobs` returned `200 OK` with `total=0, items=0` (real DB response, no mock data).

---

## 5. Recommended Next Steps (Without Modifying Code Here)
1. **Seed Sample Jobs (for local demo):** Optionally add 2–3 clearly labeled `isSample: true` jobs in `backend/prisma/seed.ts` (owned by the sample customer `anita.contractor@demo.kaamsetu.local`), OR log in as `anita.contractor@demo.kaamsetu.local` (`DemoCustomer123!`) and post a real job at `/customer/jobs/new`.
2. **Update OpenAPI Spec:** Sync `backend/src/routes/docs.routes.ts` with all implemented Phase 2–6 endpoints so `/api/v1/docs` and `/api/v1/docs.json` reflect the full API.
