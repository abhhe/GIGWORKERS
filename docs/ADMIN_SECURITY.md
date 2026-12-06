# KAAM-SETU — Admin Security & Audit Controls

## 1. Authentication & Authorization
- Admin accounts cannot be registered via public endpoints (`/api/v1/auth/register/admin` does not exist; passing `role` in registration returns `403`).
- Admin accounts are provisioned via protected seed/CLI mechanisms (`prisma/seed.ts`).
- Every `/api/v1/admin/*` endpoint enforces `requireAuth`, `requireRole('ADMIN')`, and `adminRateLimiter`.
- Administrators cannot deactivate their own account (`400 Bad Request`).
- Administrators cannot view user passwords, reset user passwords, or impersonate users.

## 2. Audit Logging
- Privileged actions (`VERIFICATION_*`, `COMPLAINT_*`, `RESTRICT_USER`, `REACTIVATE_USER`, `MODERATE_JOB`, `MODERATE_REVIEW`, `MODERATE_PROJECT`) are recorded in `AuditLog` with `actorId`, `action`, `entityType`, `entityId`, `details` (`before`/`after`/`reason`), and `createdAt`.
- `AuditLog` has no `PUT`, `PATCH`, or `DELETE` endpoints; it is append-only through application workflows.
- Passwords, JWTs, and private secrets are never written to `AuditLog`.

## 3. Known Security Limitations
- Multi-Factor Authentication (MFA) is **not** implemented for `ADMIN` accounts in this hackathon build; admin access relies on strong password hashing (`bcryptjs`) + signed JWTs + rate limiting.
- Admin re-authentication prompts before high-impact actions are handled via confirmation/reason prompts rather than a separate password re-entry challenge.
