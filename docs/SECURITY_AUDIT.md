# KAAM-SETU — Phase 7 Security Audit Report

## 1. Verified Security Controls
- **Password Hashing:** `bcryptjs` (10 salt rounds). `passwordHash` is omitted via explicit projections (`sanitizeUser`) across all endpoints.
- **Session & Token Invalidation:** JWT (`HS256`, `jti` UUID) stored in `httpOnly`, `SameSite=Lax` cookie + Bearer header; `POST /api/v1/auth/logout` persists `jti` in `RevokedToken` and rejects subsequent requests (`401`).
- **RBAC & Privilege Escalation Prevention:** `requireAuth` and `requireRole` enforced server-side on all protected routes. Public admin registration does not exist (`404`); passing `role` in registration body returns `403`.
- **Upload Security:** `multer` memory storage (`max 5 MB`) + magic-byte signature verification (JPEG/PNG/WEBP for public `/uploads`, plus PDF for private `private_uploads/`). Public `/uploads` sets `X-Content-Type-Options: nosniff`. Private verification docs are streamed only to `ADMIN`.
- **Moderation Isolation:** Hidden reviews and portfolio projects (`isHidden: true`) are filtered from all public endpoints and KaamScore calculations.
- **Rate Limiting:** Configured on `/api/v1/auth/*`, `/api/v1/admin/*`, and `/api/v1/ai/*` (disabled only when `NODE_ENV === 'test'`).
- **AI Safety:** Server-side `GEMINI_API_KEY`, `AbortController` timeout, Zod output validation, untrusted input sanitization, and explicit worker consent/approval before saving.

## 2. Remaining Security Risks
1. **No Admin MFA:** Admin accounts rely on password + JWT without TOTP/WebAuthn MFA.
2. **RevokedToken Growth:** Expired `jti` records are not periodically pruned.
3. **SQLite Local File:** Production deployments should migrate to PostgreSQL with TLS and managed secret rotation.
