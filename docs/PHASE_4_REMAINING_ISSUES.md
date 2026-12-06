# KAAM-SETU — Phase 4 Remaining Issues

**Date:** 2026-12-06

1. **[P0 — External Credential] Invalid `GEMINI_API_KEY` in `backend/.env`**
   - `generativelanguage.googleapis.com` rejects the configured key (`Real Gemini Provider Connectivity` fails with `ok: false`).
   - Deterministic fallback keeps all AI endpoints functional, but a valid Google AI Studio `AIza...` key is required for live Gemini responses.
2. **[P2 — Testing] No Automated Frontend / Mobile Browser E2E Suite**
   - Frontend is verified by `tsc && vite build` and manual inspection; Playwright/Cypress browser tests are not yet present.
3. **[P3 — Localization] Secondary Forms Remain English-Only**
   - Core navigation, search, and worker studio labels support `en`/`hi`/`te`; secondary forms are still in English.
