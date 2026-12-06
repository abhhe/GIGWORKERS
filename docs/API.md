# KAAM-SETU — Backend API Contract

Base URL: `/api`

## 1. Conventions

- **Authentication:** `httpOnly` cookie (`kaamsetu_token`) and/or `Authorization: Bearer <token>` header.
- **Validation:** All payloads validated via `zod`. Invalid inputs return `400 Bad Request` with `{ error, details }`.
- **Auth Errors:** `401 Unauthorized` (missing/invalid token), `403 Forbidden` (insufficient role or ownership mismatch).
- **Pagination:** List endpoints accept `?page=1&limit=12` (max `limit=50`) and return:
  ```json
  {
    "items": [],
    "pagination": { "page": 1, "limit": 12, "total": 24, "totalPages": 2 }
  }
  ```

---

## 2. Endpoints

### 2.1 Health
- `GET /api/health` — Public. Returns `{ status: "ok", timestamp }`.

### 2.2 Authentication
- `POST /api/auth/register` — Public. Body: `{ name, email, phone?, password, role: "WORKER" | "CUSTOMER", primaryTrade?, city? }`. Creates `User` (and `WorkerProfile` with unique `workerCode` if `WORKER`). Never allows self-registering as `ADMIN`.
- `POST /api/auth/login` — Public. Body: `{ email, password }`. Returns user summary + token.
- `POST /api/auth/logout` — Authenticated. Clears auth cookie.
- `GET /api/auth/me` — Authenticated. Returns current user + `workerProfile` (if `WORKER`).

### 2.3 Workers & Public Identity
- `GET /api/workers` — Public. Query: `q`, `trade`, `city`, `skill`, `availability`, `verifiedOnly`, `sort` (`kaamScore` | `experience`), `page`, `limit`. Returns paginated public worker summaries.
- `GET /api/workers/:workerCode` — Public. Returns full public worker profile, skills, portfolio projects, KaamScore breakdown, and customer-confirmed reviews. Excludes private contact/account fields.
- `PUT /api/workers/me/profile` — `WORKER` only. Updates trade, skills[], experienceYears, city, area, state, bio, dailyRateMin, dailyRateMax, availabilityStatus, preferredLanguage. Recomputes `kaamScore`.
- `POST /api/uploads/portfolio` — `WORKER` only (`multipart/form-data`, field `image`, max 5 MB, JPEG/PNG/WEBP). Returns `{ imageUrl }`.
- `POST /api/workers/me/portfolio` — `WORKER` only. Body: `{ title, category, description, location?, completedPeriod?, imageUrl?, isAiAssisted? }`. Recomputes `kaamScore`.
- `DELETE /api/workers/me/portfolio/:id` — `WORKER` only (owner check). Deletes portfolio item and recomputes `kaamScore`.
- `POST /api/workers/me/verification-request` — `WORKER` only. Body: `{ documentType, notes }`. Sets `verificationStatus = "PENDING"`.

### 2.4 Jobs & Applications
- `GET /api/jobs` — Public (enhanced when authenticated as `WORKER`). Query: `q`, `trade`, `city`, `urgency`, `page`, `limit`. Excludes `MODERATED_HIDDEN` jobs. If caller is `WORKER`, includes `matchScore` and `matchReasons[]` for each job.
- `GET /api/jobs/:id` — Public. Returns job details + required skills (and match info if `WORKER`).
- `POST /api/jobs` — `CUSTOMER` only. Body: `{ title, description, tradeCategory, requiredSkills[], city, area?, minExperienceYears?, budgetMin?, budgetMax?, urgency? }`.
- `GET /api/jobs/me/posted` — `CUSTOMER` only. Returns paginated jobs created by current customer with application counts.
- `POST /api/jobs/:id/apply` — `WORKER` only. Body: `{ coverNote?, proposedRate? }`. Computes and stores `matchScore` & `matchExplanation`.
- `GET /api/applications/me` — `WORKER` only. Returns worker's applications with job details and statuses.
- `GET /api/jobs/:id/applications` — `CUSTOMER` only (job owner check). Returns ranked applicants with `matchScore`, `matchExplanation`, and worker summary.
- `PATCH /api/applications/:id/status` — `CUSTOMER` (job owner) or `WORKER` (withdraw only).
  - `CUSTOMER` transitions: `SHORTLISTED`, `HIRED`, `REJECTED`, `COMPLETED` (sets `customerConfirmedAt`, updates job status if needed, recomputes worker `kaamScore`).
  - `WORKER` transitions: `WITHDRAWN`.
- `PATCH /api/jobs/:id/status` — `CUSTOMER` (job owner) only. Transitions: `OPEN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`.

### 2.5 Reviews
- `POST /api/applications/:id/review` — `CUSTOMER` only (job owner check, requires `application.status === "COMPLETED"`). Body: `{ rating: 1..5, comment }`. Recomputes worker `kaamScore`.

### 2.6 Intelligent Services
- `POST /api/ai/portfolio-description` — `WORKER` only. Body: `{ title, category, location?, notes }`. Uses Gemini API if configured, otherwise deterministic template. Returns `{ description, mode: "ai" | "deterministic" }`.
- `POST /api/ai/voice-parse` — `WORKER` only. Body: `{ transcript, language? }`. Extracts `{ primaryTrade?, skills[], experienceYears?, city?, bioDraft }` deterministically (or via AI if configured) without inventing facts.

### 2.7 Complaints
- `POST /api/complaints` — Authenticated (`WORKER` or `CUSTOMER`). Body: `{ targetUserId?, jobId?, reason, description }`.
- `GET /api/complaints/me` — Authenticated. Returns complaints filed by current user.

### 2.8 Administration (`ADMIN` only)
- `GET /api/admin/stats` — Platform counts (users, workers, verified workers, jobs by status, pending verifications, open complaints).
- `GET /api/admin/users` — Paginated users list with search/role filter.
- `PATCH /api/admin/users/:id/status` — Body: `{ isActive: boolean }`. Logs to `AuditLog`.
- `GET /api/admin/verifications` — List verification requests (`PENDING` first).
- `PATCH /api/admin/verifications/:id` — Body: `{ status: "APPROVED" | "REJECTED", reviewNotes? }`. Updates `WorkerProfile.verificationStatus`, recomputes `kaamScore`, logs to `AuditLog`.
- `GET /api/admin/jobs` — Paginated jobs for moderation.
- `PATCH /api/admin/jobs/:id/moderate` — Body: `{ status: "OPEN" | "MODERATED_HIDDEN", reason? }`. Logs to `AuditLog`.
- `GET /api/admin/complaints` — Paginated complaints.
- `PATCH /api/admin/complaints/:id` — Body: `{ status: "INVESTIGATING" | "RESOLVED" | "DISMISSED", resolutionNotes? }`. Logs to `AuditLog`.
- `GET /api/admin/audit-logs` — Paginated immutable admin audit history.
