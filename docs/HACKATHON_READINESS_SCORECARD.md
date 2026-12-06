# KAAM-SETU — Hackathon Readiness Scorecard

**Date:** 2026-12-06  
**Overall Honest Score:** **87 / 100**

---

## Category Breakdown

| Category | Score | Evidence & Deductions |
| :--- | :---: | :--- |
| **Problem Relevance & Social Impact** | **94 / 100** | Directly solves informal worker digital invisibility via QR Digital ID, photo/video portfolio, KaamScore, cold-start fairness boost, and EN/HI/TE + voice/TTS accessibility. |
| **Originality & Innovation** | **88 / 100** | Explainable 7-factor matching, AI site-photo defect-to-job drafting, and deterministic AI fallback. *Deduction (-12):* Live Gemini key in `.env` is currently invalid, so AI runs in deterministic fallback mode. |
| **Practical Feasibility** | **90 / 100** | Clean Express + Prisma/SQLite + React/Vite stack runs locally with zero external DB/cloud lock-in. |
| **Real-World Applicability** | **87 / 100** | Supports multi-worker jobs, per-assignment reviews, privacy controls, and offline/cash-friendly wage agreements. *Deduction (-13):* No live SMS/OTP phone verification or interactive map view yet. |
| **User Experience** | **85 / 100** | Polished Worker Studio, Find Jobs, Find Workers, and Compare pages; `0`-error Vite build. *Deduction (-15):* Secondary forms remain English-only; `FindJobsPage` needs seeded jobs for demo. |
| **Technical Implementation** | **88 / 100** | Clean TypeScript, modular services/routes, Prisma transactions, magic-byte upload security. *Deduction (-12):* No automated frontend Playwright/unit test suite. |
| **Reliability & Security** | **86 / 100** | **52/53** backend tests pass, RBAC + JWT revocation + rate limiting + magic-byte checks verified. *Deduction (-14):* 1 failing live Gemini test due to invalid `.env` key. |
| **Demonstrability During Judging** | **82 / 100** | Strong end-to-end flows, QR ID card, earnings ledger, and photo-to-job UI. *Deduction (-18):* Live Gemini demo will show `deterministic` mode unless `.env` key is replaced before judging. |

**Weighted / Overall Score:** **87 / 100**
