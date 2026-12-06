# KAAM-SETU

**KAAM-SETU** is a digital professional identity, project portfolio, and employment platform for India's informal skilled and semi-skilled workforce (electricians, plumbers, carpenters, masons, painters, welders, tile installers, and more).

---

## Architecture & Technology Stack

- **Frontend (`frontend/`):** React 19, TypeScript, Vite, Tailwind CSS, `react-router-dom`, `lucide-react`, `qrcode.react`, Browser Web Speech API (`en-IN` / `hi-IN`).
- **Backend (`backend/`):** Node.js, Express, TypeScript, Zod, `bcryptjs`, `jsonwebtoken`, `multer` (magic-byte image/PDF validation), `helmet`, `express-rate-limit`, `qrcode`.
- **Database:** SQLite via Prisma ORM (with migrations, foreign keys, unique constraints, and indexes).
- **AI Assistance:** Server-side optional Gemini API (`GEMINI_API_KEY`) with deterministic fallbacks for natural-language search, portfolio description drafts, and voice-to-profile parsing.

---

## Implemented Features

1. **Authentication & RBAC (`WORKER`, `CUSTOMER`, `ADMIN`):**
   - `bcryptjs` password hashing, signed JWT (`httpOnly` cookie + Bearer), server-side token revocation on logout, rate-limited auth endpoints, and strict role/ownership enforcement.
2. **Worker Identity, Skills & Portfolio:**
   - Unique Worker ID (`KS-W-XXXXXX`), scannable QR code & printable Digital Worker ID Card, before/after portfolio galleries with magic-byte validated image uploads, transparent profile completion %, and privacy controls.
3. **Customer Discovery, Matching & Shortlists:**
   - Multi-filter database search (profession, skills, location, experience, availability, rating, verification), side-by-side worker comparison (up to 3), persistent shortlists, consent-controlled enquiries, and explainable job-fit scoring.
4. **Job Lifecycle, Hiring & Reviews:**
   - Job posting (`DRAFT` / `OPEN` / `PAUSED` / `CLOSED` / `CANCELLED`), worker applications & status transitions, concurrency-safe hiring transactions, two-party work completion confirmation, genuine customer reviews, and in-app notifications.
5. **AI & Multilingual/Voice Assistance:**
   - Natural-language search filter extraction, consent-gated portfolio description drafts (requiring explicit worker approval), EN/HI UI toggle, and Web Speech API voice input with text fallback.
6. **Admin Console & Trust/Safety:**
   - Database-backed metrics, worker verification queue with private document streaming, complaint/dispute management (with internal admin notes hidden from users), content moderation, user account restrictions, and immutable `AuditLog`.

---

## Local Setup & Execution

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env and set a strong JWT_SECRET (16+ chars)
npx prisma migrate dev
npm run prisma:seed
npm run dev
```
Backend runs at `http://localhost:4000`.
- Health check: `http://localhost:4000/api/v1/health`
- API Documentation: `http://localhost:4000/api/v1/docs` (OpenAPI JSON: `/api/v1/docs.json`)

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173` (proxying `/api` and `/uploads` to `localhost:4000`).

### 3. Running Automated Tests
```bash
cd backend
npm test
npm run typecheck
npm run build
```
```bash
cd frontend
npm run build
```

---

## Demo Accounts (Seeded for Local Demonstration)

> These accounts are clearly flagged `isSample = true` in the database and UI. Never use development seed credentials in production.

- **Sample Worker:** `ramesh.electrician@demo.kaamsetu.local` / `DemoWorker123!`
- **Sample Customer:** `anita.contractor@demo.kaamsetu.local` / `DemoCustomer123!`

---

## Documentation Index

- [Project Plan](docs/PROJECT_PLAN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE.md)
- [API Contract](docs/API.md)
- [AI Features](docs/AI_FEATURES.md) & [Matching Logic](docs/MATCHING_LOGIC.md)
- [Admin Module](docs/ADMIN_MODULE.md) & [Admin Security](docs/ADMIN_SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md) & [Demo Script](docs/DEMO_SCRIPT.md)
- [QA Audit Report](docs/QA_AUDIT_REPORT.md)

---

## Known Limitations

- Admin Multi-Factor Authentication (MFA) is not implemented.
- Multi-worker jobs (`workersRequired > 1`) currently allow one review per job rather than per-assignment reviews.
- On ephemeral free-tier hosting without persistent disks, SQLite files and local `uploads/` do not survive container restarts (use `render.yaml` persistent disk or PostgreSQL + object storage for production).
- Public cloud deployment URLs are not provisioned from this local workspace; see [DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) to deploy via Render + Vercel.
