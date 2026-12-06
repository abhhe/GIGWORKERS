# KAAM-SETU — Functional Test Results (Audit Execution)

## 1. Executed Commands & Observed Results
- **Backend Automated Suite (`cd backend && npm test`):**
  - **Result:** `8 test files passed (8), 48 passed | 1 skipped (49), 0 failed`
  - **Duration:** `49.65s`
  - **Isolated DB:** `backend/prisma/test.db`
- **Backend Typecheck & Build (`npm run typecheck && npm run build`):** Passed (`0` errors).
- **Frontend Production Build (`cd frontend && npm run build`):** Passed (`3.62s`, `0` errors).

## 2. Suite-by-Suite Breakdown
| Suite | Passed | Failed | Skipped | Notes |
| :--- | ---: | ---: | ---: | :--- |
| `tests/auth.test.ts` | 13 | 0 | 0 | Registration, login, JWT revocation, RBAC, persistence |
| `tests/phase2.test.ts` | 8 | 0 | 0 | Profile CRUD, skills, portfolio, magic-byte uploads, QR, privacy |
| `tests/phase3.test.ts` | 7 | 0 | 0 | Dashboard, search/filters, shortlist, comparison, matching, enquiries |
| `tests/phase4.test.ts` | 5 | 0 | 0 | Jobs, applications, concurrent hiring, completion, reviews, notifications |
| `tests/phase5.test.ts` | 7 | 0 | 0 | Normalized matching, sensitive-attribute immunity, NL search, AI fallback |
| `tests/phase6.test.ts` | 4 | 0 | 0 | Admin RBAC, verification & private docs, complaint isolation, moderation, audit |
| `tests/phase7_e2e_regression.test.ts` | 1 | 0 | 0 | Full cross-role E2E journey & `isHidden` moderation regression |
| `tests/ai_integration.test.ts` | 3 | 0 | 1 | Mocked 401/404/429/timeout/malformed/200; **1 real Gemini test skipped (`BLOCKED` locally)** |
| **Total** | **48** | **0** | **1** | |
