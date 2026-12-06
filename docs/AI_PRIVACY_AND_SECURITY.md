# KAAM-SETU — AI Privacy, Safety & Security

## 1. Secret & Provider Isolation
- All AI provider keys (`GEMINI_API_KEY`) are read strictly on the backend from environment variables (`src/config/env.ts`) and are never exposed to `frontend/`.

## 2. Prompt Injection & Output Validation
- Untrusted user inputs (search queries, portfolio notes, voice transcripts) are sanitized (`sanitizeUntrustedText`, stripping control characters and bounding length) and passed inside a JSON data block marked as untrusted data, never concatenated as system instructions.
- All structured AI responses are validated with `zod` schemas before reaching application logic. Invalid responses are discarded and handled via deterministic fallback.
- Generated text is never executed as code.

## 3. Consent, Ownership & Auditability
- **Consent:** `POST /api/v1/ai/portfolio-description` requires `consentConfirmed: true` (`400 Bad Request` otherwise).
- **Human-in-the-Loop Approval:** AI-generated portfolio drafts are never saved automatically to the database; workers must explicitly approve or restore their original text.
- **RBAC:** Worker AI endpoints (`/portfolio-description`, `/voice-parse`) enforce `requireAuth` and `requireRole('WORKER')`.
- **Audit Logging:** Portfolio AI draft generation logs an `AI_PORTFOLIO_DRAFT` entry in `AuditLog` without storing sensitive personal details.
- **Minimal Data Sharing:** Passwords, tokens, phone numbers, and emails are never sent to external AI providers.
