# KAAM-SETU — AI Troubleshooting Guide

| `lastErrorCategory` | Meaning | Resolution |
| :--- | :--- | :--- |
| `NOT_CONFIGURED` | `GEMINI_API_KEY` is missing or empty on the backend service. | Add `GEMINI_API_KEY` in Render Backend Environment Variables and redeploy. Deterministic fallback remains active. |
| `INVALID_KEY` | Gemini API returned `401` or `403`. | Verify the key in Render has no extra spaces, is not expired/revoked, and has Generative Language API enabled. |
| `MODEL_NOT_FOUND` | Gemini API returned `404` for `AI_MODEL`. | Set `AI_MODEL=gemini-2.0-flash` (or another supported Gemini `v1beta` model). |
| `RATE_LIMITED` | Gemini API returned `429`. | Wait for quota reset or upgrade Gemini API quota; deterministic fallback handles requests automatically. |
| `TIMEOUT` | Request exceeded `AI_TIMEOUT_MS` (default `8000` ms). | Increase `AI_TIMEOUT_MS` (up to `30000`) in Render Environment if needed. |
| `MALFORMED_RESPONSE` | Provider response failed `zod` JSON validation. | Automatic deterministic fallback prevents app crashes; check `AI_MODEL` compatibility. |
