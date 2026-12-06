# KAAM-SETU — Hackathon Evaluation (Evidence-Based)

| Evaluation Category | Weight | Score | Evidence & Deductions |
| :--- | ---: | ---: | :--- |
| Problem alignment and social impact | 15 | 14 | Solves informal worker identity, QR cards, and transparent reputation without fabricating credentials. (-1: limited regional language coverage beyond EN/HI). |
| Functional completeness | 20 | 17 | Full worker, customer, job, hiring, completion, review, complaint, and admin loops implemented. (-3: no password recovery, no worker-to-customer reviews, multi-worker job review limited to 1). |
| Technical implementation and architecture | 15 | 14 | Clean TS Express+Prisma+React+Vite separation, migrations, transactions, code-splitting (`290.23 kB` main chunk). (-1: SQLite single-node limit). |
| AI integration and usefulness | 10 | 7 | Clean centralized Gemini `fetch` adapter, diagnostics, consent/approval gates, deterministic fallbacks. (-3: live Gemini API not yet verified with a real key). |
| UI/UX and accessibility | 10 | 7 | Responsive Tailwind layouts, `aria-label` & `role="alert"` fixes, clean builds. (-3: no Playwright/axe-core browser verification). |
| Security and privacy | 10 | 8 | `bcryptjs`, `RevokedToken` logout, RBAC, magic-byte upload checks, private verification docs, rate limiting. (-2: no Admin MFA, `localStorage` JWT). |
| Reliability and testing | 10 | 9 | 48/49 automated tests passing across 8 suites including concurrency & moderation regression. (-1: 1 live AI test skipped locally, no browser E2E). |
| Deployment and demonstration readiness | 5 | 3 | `render.yaml`, GitHub CI, `README.md`, and backup/demo docs ready. (-2: not yet deployed to live public Render/Vercel URLs). |
| Originality and practical feasibility | 5 | 5 | Practical QR Worker ID, Before/After portfolio, and offline-resilient deterministic fallbacks. |
| **Total** | **100** | **84** | **Evidence-based score: 84 / 100** |
