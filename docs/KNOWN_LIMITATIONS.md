# KAAM-SETU — Known Limitations

**Date:** 2026-12-06

1. **Live Gemini Key:** `GEMINI_API_KEY` in `backend/.env` is rejected by `generativelanguage.googleapis.com`; AI features run in deterministic fallback mode until replaced with a valid `AIza...` key.
2. **Cloud Deployment:** Not yet deployed to Render/Vercel; currently verified on `localhost:5173` and `localhost:4000`.
3. **Browser E2E Automation:** No Playwright/Cypress suite; Chrome remote debugging was unavailable on the host.
4. **SQLite in Production:** Works on a single-instance persistent disk, but multi-instance scaling would require switching `DATABASE_URL` to PostgreSQL.
