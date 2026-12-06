# KAAM-SETU — Production Configuration

## 1. Backend Environment Variables (`backend/.env`)

| Variable | Required | Purpose | Validation |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Yes | `development` \| `test` \| `production` | Startup fails in `production` if placeholder `JWT_SECRET` is used |
| `PORT` | Yes | HTTP port (default `4000`) | Positive integer |
| `DATABASE_URL` | Yes | Prisma SQLite URL | Non-empty string |
| `JWT_SECRET` | Yes | Signing key for JWTs | Minimum 16 chars (32+ recommended) |
| `JWT_EXPIRES_IN` | No | Token lifetime (default `7d`) | Valid JWT duration |
| `CORS_ORIGIN` | Yes | Comma-separated allowed frontend origins | Restricted CORS allowlist |
| `PUBLIC_APP_URL` | Yes | Base URL embedded in Worker QR codes | Valid URL |
| `GEMINI_API_KEY` | No | Optional Gemini API key | Deterministic fallback when omitted |
| `AI_MODEL` | No | Gemini model name (default `gemini-2.0-flash`) | String |
| `AI_TIMEOUT_MS` | No | AI request timeout (default `8000`) | `500–30000` ms |

## 2. Frontend Environment Variables (`frontend/.env`)

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | In split-origin prod | Backend base URL (e.g. `https://api.example.com`); empty locally to use Vite proxy |

Never place backend secrets (`JWT_SECRET`, `GEMINI_API_KEY`, `DATABASE_URL`) in `VITE_*` variables.
