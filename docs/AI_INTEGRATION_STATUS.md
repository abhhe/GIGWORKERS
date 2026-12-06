# KAAM-SETU — Independent AI Integration Status

- **Actual Provider:** Google Gemini (`generativelanguage.googleapis.com/v1beta/models/${AI_MODEL}:generateContent`)
- **Transport:** Node.js native `fetch` + `zod` validation (`backend/src/services/ai.service.ts`)
- **Configured Model:** `gemini-2.0-flash` (`AI_MODEL` env var)
- **Required Backend Env Var:** `GEMINI_API_KEY` (never placed in `frontend/`)

## Status Summary
- **Deterministic Matching (`matching.service.ts`):** `VERIFIED WORKING` (non-LLM, explainable weighted scoring).
- **AI Diagnostics (`GET /api/v1/ai/status`):** `VERIFIED WORKING` (reports `NOT_CONFIGURED` locally without leaking secrets).
- **NL Search, Portfolio Assistant, Job Description Assistant, Worker Assistant, Voice Parser:** `PARTIALLY IMPLEMENTED` — Backend endpoints, RBAC, consent checks, and deterministic fallbacks are `VERIFIED WORKING`; live Gemini API responses are `BLOCKED` locally because `GEMINI_API_KEY` is unset, and `MOCKED ONLY` in unit tests (`ai_integration.test.ts`).
- **Browser Web Speech API (`VoiceInputButton.tsx`):** `IMPLEMENTED BUT NOT VERIFIED` in a live browser.
