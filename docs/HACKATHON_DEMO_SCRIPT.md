# KAAM-SETU — 5-Minute Hackathon Demo Script

1. **Problem (0:30):** India's informal skilled workers rely on word-of-mouth and remain digitally invisible.
2. **Landing & Multilingual Accessibility (0:45):** Open `http://localhost:5173/`, toggle `EN / हिन्दी / తెలుగు`, show Worker/Customer CTAs.
3. **Worker Digital Identity & Portfolio (1:15):** Log in as worker (`ramesh.electrician@demo.kaamsetu.local`) -> show Worker Studio Dashboard (Profile Completion, Earnings Ledger, Milestone Trust Badges, AI Worker Assistant + `ReadAloudButton`), then **Digital Worker ID & QR** (`/worker/id-card`) and **My Portfolio** (photos + video).
4. **Customer Discovery & Explainable Matching (1:00):** Open **Find Workers** (`/workers`), click **Use My Location** / **Nearest First**, inspect `distanceKm` badge and 7-factor **Job Fit** explanation, compare workers side-by-side.
5. **Job Posting & Hiring Flow (1:00):** Open **Post a Job** (`/customer/jobs/new`) -> show **Snap a Site Photo** AI draft + **Find Jobs** (`/jobs`) + `ReadAloudButton` on job details.
6. **Architecture & Social Impact (0:30):** Summarize Express + Prisma + React + deterministic AI fallback + security (magic-byte upload checks, RBAC, JWT revocation).
