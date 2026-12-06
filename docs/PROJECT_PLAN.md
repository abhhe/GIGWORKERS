# KAAM-SETU — Project Plan

## 1. Executive Summary

**KAAM-SETU** is a digital worker identity, project portfolio, and employment platform built for India's informal skilled and semi-skilled workforce (electricians, plumbers, carpenters, masons, painters, welders, AC technicians, etc.).

This document defines the architecture, scope, and execution plan for an **8-hour individual hackathon build**, prioritizing:
- Real backend persistence (no static mock data for core workflows)
- Strict server-side Role-Based Access Control (`WORKER`, `CUSTOMER`, `ADMIN`)
- Mobile-first worker usability with multilingual/voice-assisted entry
- Transparent, explainable matching and reputation (`KaamScore`)
- Public GitHub repository compliance (`< 10 MB`)

---

## 2. Inspected Environment & Tooling

Verified on the local development machine:
- **OS:** Windows (PowerShell 5.1)
- **Workspace:** `c:\Users\Racharla Abhinavteja\OneDrive\Desktop\gigworkers` (initially empty)
- **Node.js:** `v25.2.1`
- **npm:** `11.6.2`
- **Python:** `3.14.3`
- **Git:** `2.54.0.windows.1`
- **pnpm:** Not installed (project will use `npm` exclusively)

---

## 3. Recommended Technology Stack

To maximize delivery speed, type safety, and maintainability within 8 hours without unnecessary dependencies:

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | React 18 + TypeScript + Vite | Fast HMR, zero SSR/hydration friction, strict typing, clean SPA routing (`react-router-dom`) |
| **Styling** | Tailwind CSS + `lucide-react` | Rapid mobile-first UI, consistent spacing/typography, clean icons without bloat |
| **QR Codes** | `qrcode.react` (or `qrcode`) | Instant client-side SVG/Canvas QR generation for Worker Public IDs, zero external API calls |
| **Voice Input** | Browser Web Speech API (`SpeechRecognition`) | Built-in regional Indian language support (`hi-IN`, `te-IN`, `ta-IN`, `en-IN`) with zero extra dependencies |
| **Backend** | Node.js + Express + TypeScript | Predictable REST API, easy middleware composition, fast `supertest` integration |
| **Validation** | `zod` | Shared/strict request body, query, and parameter validation with clear 400 error messages |
| **Database & ORM** | SQLite + Prisma ORM | Zero-config local DB, real foreign keys/constraints, built-in migrations (`prisma migrate`), easy test isolation |
| **Auth & Security** | `bcryptjs` + `jsonwebtoken` + `helmet` | Industry-standard password hashing, stateless/cookie JWTs, HTTP security headers |
| **File Uploads** | `multer` (local disk `/uploads`) | Simple, reliable image upload with strict MIME type (`image/jpeg`, `image/png`, `image/webp`) and size (`<= 5 MB`) checks |
| **Testing** | `vitest` + `supertest` | Fast TypeScript test runner for auth, RBAC, matching, KaamScore, and hiring workflows |
| **AI Assistance** | Optional Gemini API (`fetch`) + Deterministic Fallback | Zero-SDK `fetch` call when `GEMINI_API_KEY` is set; deterministic template fallback guarantees 100% uptime |

---

## 4. User Roles & Core Capabilities

1. **`WORKER`**
   - Register/login, manage professional profile, skills, experience, city/area, daily rate range, and availability.
   - Generate unique Worker ID (e.g., `KS-W-0001`) and shareable QR-code public profile (`/w/:workerCode`).
   - Create project portfolio items with uploaded photos and optional AI-assisted descriptions.
   - Use regional-language voice-to-profile assistant to populate bio/skills/project notes.
   - Discover jobs ranked by explainable match score, apply, track application statuses, and view customer-confirmed work history & reviews.
   - Submit verification requests and file complaints.

2. **`CUSTOMER`**
   - Register/login, search/filter workers by trade, skill, city/area, availability, verification status, and KaamScore.
   - View complete worker profiles, project portfolios, and reviews.
   - Publish job requirements with required skills, location, experience, and budget range.
   - Review applicants (with match score & explanation), shortlist, hire, mark jobs completed, and submit verified reviews.
   - File complaints if issues arise.

3. **`ADMIN`**
   - Secure admin dashboard with platform statistics (users, workers, verified workers, open/completed jobs, open complaints).
   - User management (activate/deactivate accounts).
   - Worker verification workflow (review, approve, or reject verification requests).
   - Job moderation (hide/restore inappropriate or fraudulent jobs).
   - Complaint management (investigate, resolve, or dismiss).
   - Full immutable audit log of administrative actions.

---

## 5. Data Integrity & Provenance Rules

Every piece of worker reputation data must clearly distinguish its provenance:
- **Self-reported:** Bio, skills, years of experience, self-uploaded portfolio projects.
- **Platform-reviewed:** Worker verification badge (`VERIFIED` by Admin after reviewing verification request).
- **Customer-confirmed:** Completed job records (`JobApplication.status = COMPLETED` confirmed by Customer) and Customer `Review` ratings.
- **Independently verified:** Reserved/explicitly labeled only when external verification exists; never fabricated.

Sample/demo records seeded for demonstration must be marked `isSample = true` and visibly badged as **Demo Account / Sample Data** in the UI—never presented as real verified workers.

---

## 6. Intelligent Features (Explainable & Safe)

1. **Explainable Job-Worker Matching (`0–100` score):**
   - Skill overlap (`50 pts`)
   - Location match: exact area + city (`25 pts`), same city (`18 pts`)
   - Experience suitability (`15 pts`)
   - Availability bonus (`10 pts`)
   - Returns human-readable `reasons[]` (e.g., `"Matches 2/2 required skills (Wiring, MCB Panel)"`, `"Located in Hyderabad"`).
2. **Transparent `KaamScore` (`0–100`):**
   - Profile completeness (`20 pts`)
   - Portfolio depth (`20 pts`, capped)
   - Platform verification (`20 pts`)
   - Customer-confirmed completed jobs (`20 pts`)
   - Average customer review rating (`20 pts`)
   - Breakdown is stored and displayed to both workers and customers.
3. **AI-Assisted Portfolio Descriptions:**
   - Uses only user-provided fields (trade, title, location, materials/notes).
   - Never fabricates experience, certificates, or reviews.
   - Deterministic template fallback if `GEMINI_API_KEY` is absent or API fails.
4. **Voice-to-Profile Assistance:**
   - Browser Web Speech API with language selector (`English`, `Hindi`, `Telugu`, `Tamil`).
   - Transcript parsed into structured fields (skills, experience years, city, bio draft) via deterministic keyword/regex extractor (with optional AI enhancement).

---

## 7. Repository & Size Compliance

- `.gitignore` excludes `node_modules/`, `dist/`, `build/`, `*.db`, `*.db-journal`, `backend/uploads/*` (except `.gitkeep`), and `.env`.
- Total tracked repository size will remain well under **10 MB** (estimated `< 1 MB`).
