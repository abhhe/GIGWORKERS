# KAAM-SETU — RozgaarSetu Reference Analysis

**Reference Repository:** `https://github.com/codehb01/rozgaarsetu` (MIT License)  
**Date:** 2026-12-06

---

## 1. Visual & UX Patterns Observed in RozgaarSetu
1. **Landing Page & Hero:** Clean white/slate surface with indigo/blue primary accents, clear value proposition, dual primary CTAs (*Find Workers* / *Post a Job*), category pills, and trust/how-it-works sections.
2. **Navigation:** Single-row sticky header with clear active state, role-aware links, and mobile menu.
3. **Worker Discovery (`app/(main)/customer/search/page.tsx`):**
   - Location-aware search (`useLocation()`, Nominatim autocomplete, preset cities).
   - Category pills, sort dropdown (`relevance`, `nearest`, `rating`, `experience`), and structured worker cards.
4. **Worker Profile (`app/(main)/workers/[slug]/page.tsx`) & Portfolio (`PreviousWork`):**
   - Header with avatar/initials, trade, location, skills, previous work gallery, and booking action.
5. **Dashboards & Earnings (`app/(main)/worker/earnings/page.tsx`):**
   - Monthly earnings summary, % change, and per-job breakdown.
6. **Job Lifecycle & Reviews (`app/api/jobs/[id]/route.ts`, `components/review-dialog.tsx`):**
   - Clear status transitions, proof-of-work, and post-completion star ratings.

---

## 2. Mapping RozgaarSetu to KAAM-SETU

| Area | RozgaarSetu Pattern | KAAM-SETU Status |
| :--- | :--- | :--- |
| **Landing Page** | Hero + CTAs + Categories + How It Works + Footer | **Implemented & Polished** (`HomePage.tsx` with `hero_workers.jpg` + live stats) |
| **Navigation** | Sticky header + role links + mobile drawer | **Implemented & Polished** (`Navbar.tsx` + EN/HI/TE switcher) |
| **Worker Discovery** | Location search + `nearest` sort + category/skill filters | **Implemented** (`FindWorkersPage.tsx` + `"Use My Location"` + `distanceKm` badges) |
| **Worker Profile & QR ID** | Public profile + portfolio | **Implemented (Superior in KAAM-SETU)** (`PublicWorkerProfilePage.tsx` + `DigitalIdCardPage.tsx` QR + Milestone Badges) |
| **Find Jobs** | Searchable job board + apply | **Implemented & Polished** (`FindJobsPage.tsx` + `JobDetailPage.tsx` + `ReadAloudButton`) |
| **Worker Dashboard & Earnings** | KPI cards + earnings ledger | **Implemented** (`WorkerDashboardPage.tsx` + `/me/earnings` + AI Assistant + `ReadAloudButton`) |
| **Clerk Auth / PostgreSQL / Razorpay** | Clerk + Postgres + Razorpay | **Incompatible / Excluded** (KAAM-SETU uses self-hosted JWT + Prisma/SQLite + offline-friendly wage agreements) |
