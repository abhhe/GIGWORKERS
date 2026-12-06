# KAAM-SETU — Centralized AI Architecture

## 1. Provider & Transport
- **Provider:** Google Gemini (`generativelanguage.googleapis.com/v1beta/models/${AI_MODEL}:generateContent`)
- **Transport:** Node.js native `fetch` inside `backend/src/services/ai.service.ts` (zero external SDK dependency).
- **Default Model:** `gemini-2.0-flash` (configurable via `AI_MODEL`).

## 2. Centralized Request Flow (`callGeminiJson`)
1. Checks `env.GEMINI_API_KEY`; if absent, sets `lastErrorCategory = 'NOT_CONFIGURED'` and returns `null` so deterministic fallback runs immediately.
2. Enforces `AI_TIMEOUT_MS` (default `8000` ms) via `AbortController` and retries transient `429`/`5xx` at most once.
3. Wraps sanitized user input inside a JSON data block marked as untrusted user data.
4. Validates provider JSON output with `zod`; discards malformed output (`MALFORMED_RESPONSE`).
5. Never exposes `GEMINI_API_KEY` in responses, logs, or frontend bundles.

## 3. Connected Endpoints
- `GET /api/v1/ai/status` — Safe diagnostics (`configured`, `provider`, `model`, `available`, `lastErrorCategory`).
- `POST /api/v1/ai/status/test` (`ADMIN` only) — Minimal live connectivity check.
- `POST /api/v1/ai/parse-search` — Natural-language worker search filter extraction (`FindWorkersPage.tsx`).
- `POST /api/v1/ai/portfolio-description` (`WORKER` only) — Consent-gated portfolio draft (`ProjectFormPage.tsx`).
- `POST /api/v1/ai/voice-parse` (`WORKER` only) — Voice/text profile extraction (`EditProfilePage.tsx`).
- `POST /api/v1/ai/job-description` (`CUSTOMER` only) — Consent-gated job description draft (`PostJobPage.tsx`).
- `POST /api/v1/ai/worker-assistant` (`WORKER` only) — Profile-aware platform Q&A (`WorkerDashboardPage.tsx`).
