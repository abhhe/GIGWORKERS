# KAAM-SETU — Environment Variable Checklist

**Date:** 2026-12-06  
*(Never commit real secrets to Git.)*

## Backend (`backend/.env` or Hosting Dashboard)
| Variable | Required in Prod | Description |
| :--- | :---: | :--- |
| `NODE_ENV` | Yes | Set to `production` |
| `PORT` | Yes | Server port (e.g., `4000` or platform `PORT`) |
| `CORS_ORIGIN` | Yes | Exact deployed frontend URL (e.g., `https://kaam-setu.vercel.app`) |
| `PUBLIC_APP_URL` | Yes | Deployed frontend URL for QR code links |
| `DATABASE_URL` | Yes | `file:./dev.db` (on persistent volume) or PostgreSQL URL |
| `JWT_SECRET` | Yes | Strong random 32+ character secret |
| `JWT_EXPIRES_IN` | Yes | e.g., `7d` |
| `GEMINI_API_KEY` | Optional | Valid Google AI Studio `AIza...` key (deterministic fallback used if omitted/invalid) |
| `AI_MODEL` | Optional | `gemini-2.0-flash` |
| `AI_TIMEOUT_MS` | Optional | `8000` |

## Frontend (`frontend/.env` or Vercel/Netlify)
| Variable | Required in Prod | Description |
| :--- | :---: | :--- |
| `VITE_API_BASE_URL` | Yes | Deployed backend base URL (no trailing slash) |
