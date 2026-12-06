# KAAM-SETU — Permanent RozgaarSetu-Inspired Design System

**Status:** PERMANENT LOCKED DESIGN STANDARD  
**Reference:** `https://github.com/codehb01/rozgaarsetu` (MIT License)  
**Effective Date:** 2026-12-06

---

## 1. Core Design Tokens
- **Canvas & Surfaces:** `bg-slate-50` page background, `bg-white` elevated cards with `border-slate-200/90`, `rounded-2xl`, `shadow-xs`.
- **Primary Brand Accent:** `indigo-600` (`#4f46e5`) / `indigo-700` hover; `indigo-50` tinted badges and active pills.
- **Typography:** Clean sans-serif hierarchy (`text-2xl font-bold text-slate-900` page titles, `text-base font-semibold text-slate-900` card headings, `text-sm text-slate-600` body, `text-xs text-slate-500` metadata).
- **Semantic Status Colors:** `emerald` (verified / available / completed), `amber` (badges / warnings / pending), `rose` (errors / unavailable).
- **Layout Width & Spacing:** `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6` across all main pages.

## 2. Reusable Shared Components (Mandatory Reuse)
- **Navigation & Layouts:** `Navbar.tsx`, `WorkerLayout.tsx`, `CustomerLayout.tsx`, `AdminLayout.tsx`
- **Cards & Badges:** `WorkerCard.tsx`, `StatusBadge.tsx` (`AvailabilityBadge`, `VerificationBadge`)
- **Accessibility:** `VoiceInputButton.tsx` (`en-IN` / `hi-IN` / `te-IN`), `ReadAloudButton.tsx` (`speechSynthesis`)

## 3. Non-Negotiable Rules for All Future Changes
1. Preserve the Indigo/Slate RozgaarSetu-inspired visual identity across all pages.
2. Never introduce conflicting color palettes, arbitrary shadows, or duplicate card/nav components.
3. Maintain `1440px`, `1280px`, `1024px`, `768px`, `390px`, and `360px` responsiveness with zero horizontal overflow.
4. Never sacrifice working backend/database functionality or introduce fake data.
