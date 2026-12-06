# KAAM-SETU — Independent Security Findings

## 1. Verified Security Controls
- **Password Hashing:** `bcryptjs` (10 rounds); `passwordHash` excluded from all API projections.
- **Token & Session Security:** JWT `HS256` with `jti` stored in `httpOnly`, `SameSite=Lax` cookie + Bearer; `POST /api/v1/auth/logout` revokes `jti` in `RevokedToken`.
- **RBAC & Privilege Escalation:** Server-side `requireAuth` + `requireRole`; no public admin registration route; `role` rejected on public registration (`403`).
- **File Upload Security:** `multer` memory storage (`<= 5 MB`) + magic-byte checks (JPEG/PNG/WEBP/PDF); `X-Content-Type-Options: nosniff` on `/uploads`; verification docs stored in `private_uploads/` and streamed only to `ADMIN`.
- **Rate Limiting:** Active on `/api/v1/auth/*`, `/api/v1/admin/*`, and `/api/v1/ai/*`.
- **AI Input/Output Safety:** Server-side `GEMINI_API_KEY`, input sanitization, untrusted-data framing, and `zod` response validation.

## 2. Open Security Findings
- **P1 — No Admin MFA:** Admin accounts use password + JWT without TOTP/WebAuthn MFA.
- **P2 — No Scheduled `RevokedToken` Pruning:** Expired `jti` rows remain in SQLite indefinitely.
- **P2 — Dual Auth Transport (Cookie + Bearer):** Using `SameSite=Lax` cookies alongside `localStorage` Bearer tokens is convenient for SPA + API testing, but `localStorage` tokens are exposed if an XSS vector were ever introduced.
