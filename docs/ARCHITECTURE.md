# KAAM-SETU — System Architecture

## 1. High-Level Architecture

KAAM-SETU uses a clean, two-package client-server architecture within a single repository:
- **`frontend/`**: React + TypeScript + Vite SPA communicating via JSON REST APIs.
- **`backend/`**: Express + TypeScript REST API with Prisma ORM and SQLite persistence, plus local disk storage for validated portfolio images.

```mermaid
flowchart LR
    User["User Browser (Worker / Customer / Admin)"] -->|HTTP / Vite Proxy| FE["Frontend SPA (React + Vite + TS)"]
    FE -->|REST JSON + JWT| API["Backend API (Express + TS)"]
    FE -->|GET /uploads/*| Static["Express Static Media"]
    API -->|Zod Validation + RBAC| Services["Domain Services (Matching, KaamScore, AI, Audit)"]
    Services -->|Prisma Client| DB[("SQLite Database")]
    API -->|Multer Disk Write| Uploads[("Local /uploads Dir")]
    Services -.->|Optional HTTPS| Gemini["Gemini API (with Deterministic Fallback)"]
```

---

## 2. Repository Directory Structure

```text
gigworkers/
├── docs/
│   ├── PROJECT_PLAN.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API.md
│   └── IMPLEMENTATION_ROADMAP.md
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/
│   │   │   └── env.ts
│   │   ├── middleware/
│   │   │   ├── auth.ts
│   │   │   ├── errorHandler.ts
│   │   │   ├── upload.ts
│   │   │   └── validate.ts
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   ├── worker.routes.ts
│   │   │   ├── job.routes.ts
│   │   │   ├── review.routes.ts
│   │   │   ├── ai.routes.ts
│   │   │   ├── complaint.routes.ts
│   │   │   └── admin.routes.ts
│   │   ├── services/
│   │   │   ├── matching.service.ts
│   │   │   ├── kaamscore.service.ts
│   │   │   ├── ai.service.ts
│   │   │   └── audit.service.ts
│   │   ├── utils/
│   │   │   ├── db.ts
│   │   │   └── workerCode.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   │   └── api.test.ts
│   ├── uploads/
│   │   └── .gitkeep
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.ts
│   │   ├── components/
│   │   │   ├── Navbar.tsx
│   │   │   ├── ProtectedRoute.tsx
│   │   │   ├── WorkerCard.tsx
│   │   │   ├── KaamScoreBreakdown.tsx
│   │   │   ├── VoiceProfileAssistant.tsx
│   │   │   └── StatusBadge.tsx
│   │   ├── context/
│   │   │   └── AuthContext.tsx
│   │   ├── i18n/
│   │   │   └── translations.ts
│   │   ├── pages/
│   │   │   ├── HomePage.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   ├── RegisterPage.tsx
│   │   │   ├── WorkersDirectoryPage.tsx
│   │   │   ├── PublicWorkerProfilePage.tsx
│   │   │   ├── WorkerDashboardPage.tsx
│   │   │   ├── JobsBoardPage.tsx
│   │   │   ├── CustomerDashboardPage.tsx
│   │   │   └── AdminDashboardPage.tsx
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── .gitignore
└── README.md
```

---

## 3. Authentication & Role-Based Authorization (RBAC)

### 3.1 Authentication Flow
- Passwords are hashed using `bcryptjs` (salt rounds: 10).
- On `/api/auth/register` and `/api/auth/login`, the backend issues a signed JWT (`HS256`, expiry `7d`) containing `{ userId, role }`.
- The token is sent in an `httpOnly`, `SameSite=Lax` cookie **and** returned in the JSON response (or accepted via `Authorization: Bearer <token>`), allowing seamless browser sessions and clean API testing.
- `JWT_SECRET` is loaded from environment variables (`.env`), never hardcoded in production.

### 3.2 Server-Side Authorization Enforcement
- `requireAuth` middleware verifies the JWT, loads the user from the database, checks `user.isActive === true`, and attaches `req.user`.
- `requireRole(...roles)` middleware checks `roles.includes(req.user.role)` and returns `403 Forbidden` otherwise.
- **Ownership checks** are enforced in handlers/services:
  - Only the owning `WORKER` can edit their profile or delete their portfolio items.
  - Only the owning `CUSTOMER` can view applicants for their job, shortlist/hire applicants, or confirm job completion & review.
  - Only `ADMIN` can access `/api/admin/*` endpoints.
- **Privacy protection:**
  - Public worker profiles (`/api/workers/:workerCode`) expose only professional identity fields (name, workerCode, trade, skills, city/area, experience, portfolio, reviews, KaamScore, verification badge).
  - Private fields (email, exact phone number, passwordHash, internal complaint details, audit logs) are never exposed on public endpoints.

---

## 4. Frontend Page Structure & Navigation

### 4.1 Navigation Architecture
- **Top Navbar (Responsive / Mobile-First):**
  - Brand: **KAAM-SETU**
  - Public Links: `Find Workers` (`/workers`), `Browse Jobs` (`/jobs`)
  - Language Toggle: `EN` / `हिन्दी` (lightweight dictionary for key navigation & worker labels)
  - Auth-aware Actions:
    - Guest: `Login` (`/login`), `Register` (`/register`)
    - `WORKER`: `Worker Studio` (`/worker/dashboard`), `My Public ID` (`/w/:workerCode`), `Logout`
    - `CUSTOMER`: `Customer Hub` (`/customer/dashboard`), `Logout`
    - `ADMIN`: `Admin Console` (`/admin`), `Logout`

### 4.2 Page Map

| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Landing page explaining KAAM-SETU, quick search CTA, worker/customer entry points |
| `/login` | Public | Email/Phone + Password login |
| `/register` | Public | Role-selectable (`WORKER` / `CUSTOMER`) registration |
| `/workers` | Public | Search & filter workers (trade, skill, city, verified only, available only, sort by KaamScore) |
| `/w/:workerCode` | Public | Shareable QR-linked public worker identity card, KaamScore breakdown, portfolio gallery, customer reviews |
| `/jobs` | Public / Worker | Browse open jobs; authenticated `WORKER` sees personalized match score & explanation and can apply |
| `/worker/dashboard` | `WORKER` | Profile editor, voice-to-profile assistant, portfolio upload + AI description helper, QR ID download/view, application tracker, verification request |
| `/customer/dashboard` | `CUSTOMER` | Post new job, manage posted jobs, inspect ranked applicants, shortlist/hire, mark complete, submit review |
| `/admin` | `ADMIN` | Platform stats, user activation/deactivation, worker verification queue, job moderation, complaint resolution, audit log |

---

## 5. File Upload Security

- Handled by `multer` writing to `backend/uploads/`.
- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp` only.
- Max file size: `5 MB`.
- Filenames randomized with `crypto.randomUUID()` + safe extension to prevent path traversal and collisions.
- Static files served at `/uploads` with `X-Content-Type-Options: nosniff`.
