# KAAM-SETU — Redesign & Architecture Plan

**Date:** 2026-12-06

---

## 1. Design System
- **Brand Identity:** KAAM-SETU — *"Har Hunar Ki Pehchaan. Har Worker Ko Kaam."*
- **Color Palette:** Primary Indigo (`indigo-600` / `indigo-700`), Neutral Slate (`slate-50` background, `slate-200` borders, `slate-900` headings, `slate-600` body), Semantic Emerald (verified/available), Amber (badges/warnings), Rose (errors).
- **Typography & Spacing:** Clean sans-serif hierarchy, `max-w-7xl` page containers, `rounded-2xl` cards with `shadow-xs`, `44px`+ touch targets on mobile.
- **Reusable Components:** `Navbar.tsx`, `WorkerLayout.tsx`, `CustomerLayout.tsx`, `AdminLayout.tsx`, `WorkerCard.tsx`, `StatusBadge.tsx`, `VoiceInputButton.tsx`, `ReadAloudButton.tsx`.

## 2. Page-by-Page Redesign & Feature Plan
1. **Navbar (`Navbar.tsx`):** Single-row sticky header, no awkward line breaks, EN/HI/TE language toggle, role-aware links, responsive mobile menu.
2. **Landing Page (`HomePage.tsx`):** Hero with Indian skilled-worker illustration (`hero_workers.jpg`), dual CTAs, trade categories, How It Works, and clear footer.
3. **Worker Discovery (`FindWorkersPage.tsx` & `WorkerCard.tsx`):** `"Use My Location"` + `Nearest First` sort + `distanceKm` badges + explainable 7-factor match breakdown + shortlist/compare.
4. **Find Jobs (`FindJobsPage.tsx` & `JobDetailPage.tsx`):** Clean filter bar, urgency/budget/skill hierarchy, `ReadAloudButton` on job details, and application status tracking.
5. **Worker Studio (`WorkerDashboardPage.tsx`, `EditProfilePage.tsx`, `DigitalIdCardPage.tsx`):** Balanced 2-column layout, clickable Profile Completion steps, Earnings & Track Record ledger, Milestone Trust Badges, AI Worker Assistant with `ReadAloudButton`, and `"Detect My Coordinates"`.
6. **Customer Job Posting (`PostJobPage.tsx`):** Optional AI Site-Photo Defect-to-Job Assistant (`POST /api/v1/ai/analyze-issue`) + text AI Job Description Assistant.
