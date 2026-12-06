# KAAM-SETU — 8-Hour Implementation Roadmap & Risk Register

## 1. Feature Dependency Graph

```mermaid
flowchart TD
    Setup["1. Project Scaffold + Prisma SQLite Schema + Seed"] --> Auth["2. Auth & RBAC Middleware"]
    Auth --> WorkerCore["3. Worker Profile, Skills, Portfolio & Image Upload"]
    WorkerCore --> KaamScore["4. KaamScore & QR Public Identity (/w/:code)"]
    Auth --> CustomerJobs["5. Customer Job Posting & Worker Directory"]
    WorkerCore --> CustomerJobs
    CustomerJobs --> Matching["6. Explainable Matching + Job Application & Hiring Flow"]
    Matching --> Reviews["7. Job Completion Confirmation & Customer Reviews"]
    Reviews --> KaamScore
    Auth --> Admin["8. Admin Verification, Moderation, Complaints & Audit Logs"]
    WorkerCore --> AI["9. AI Portfolio Helper & Voice-to-Profile"]
    Admin --> QA["10. Automated Tests + E2E Verification + README"]
    AI --> QA
```

---

## 2. 8-Hour Implementation Plan

| Hour | Phase | Concrete Deliverables | Verification Gate |
| :--- | :--- | :--- | :--- |
| **Hour 1** | **Foundation & DB** | Initialize `backend/` & `frontend/`, `.gitignore`, `.env.example`, Prisma schema, initial migration, `seed.ts` (clearly labeled sample Worker, Customer, Admin accounts). | `npx prisma migrate dev` & `npx prisma db seed` succeed. |
| **Hour 2** | **Auth & RBAC** | `auth.routes.ts`, `auth.ts` middleware (`requireAuth`, `requireRole`), `bcryptjs` + JWT, Zod validation, `AuthContext` + Login/Register pages. | Register/Login works; `401`/`403` enforced on protected routes. |
| **Hour 3** | **Worker Identity & Portfolio** | Worker profile CRUD, skills management, `multer` image upload (`/api/uploads/portfolio`), portfolio CRUD, QR code public profile (`/w/:workerCode`). | Worker can edit profile, upload photo, and view QR public card. |
| **Hour 4** | **Discovery & Job Posting** | Public worker directory (`/workers`) with filters/pagination, Customer job posting (`/api/jobs`), `/jobs` board. | Customer can search workers and post jobs persisted in SQLite. |
| **Hour 5** | **Matching, Hiring & Reviews** | `matching.service.ts`, `kaamscore.service.ts`, job application flow, Customer shortlist/hire/complete, Customer review submission. | Full worker-to-employment-to-review journey works end-to-end. |
| **Hour 6** | **Admin Console** | Admin stats, user status toggle, worker verification approval/rejection, job moderation, complaints, immutable `AuditLog`. | Admin can verify a worker and see `KaamScore` & audit log update. |
| **Hour 7** | **Intelligent & Voice Features** | AI portfolio description endpoint (Gemini + deterministic fallback), Web Speech API voice-to-profile assistant, EN/HI UI toggle. | Voice transcript populates profile fields; AI helper works offline too. |
| **Hour 8** | **Testing, QA & Polish** | `vitest` + `supertest` backend test suite, `tsc --noEmit` + `vite build`, full UI walkthrough, `README.md`, repo size check (`< 10 MB`). | All backend tests pass, frontend builds cleanly, zero broken flows. |

---

## 3. Technical Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
| :--- | :--- | :--- | :--- |
| **Scope creep within 8 hours** | High | High | Build the smallest complete vertical slice (Auth → Worker → Job → Apply → Hire → Review) by Hour 5 before polishing AI/i18n. |
| **External AI API unavailable or no key** | Medium | Medium | Implement deterministic template & keyword-extractor fallbacks so AI & voice features never fail or block the demo. |
| **Web Speech API unsupported in non-Chromium browsers** | Medium | Low | Detect `SpeechRecognition` support gracefully and provide a fallback text-paste box for the same parser. |
| **Prisma / SQLite migration or Node 25 native issues** | Low | High | Verify `prisma generate` and `prisma migrate dev` in Hour 1 before writing business logic. |
| **Accidental large files in Git repo (> 10 MB)** | Low | Medium | `.gitignore` `node_modules/`, `*.db`, `dist/`, and uploaded images; verify `git count-objects` / repo size in Hour 8. |
| **Broken authorization or leaked PII** | Medium | High | Centralize `requireAuth`/`requireRole` + explicit public field projections (`select`) in Prisma queries; test `403` cases in `vitest`. |

---

## 4. Exact First Implementation Task

Once this architecture is approved:
1. Create root `.gitignore` and initialize `backend/` (`package.json`, `tsconfig.json`, `.env.example`, `prisma/schema.prisma`) and run the initial Prisma migration + seed script to verify the database layer on Node `v25.2.1`.
