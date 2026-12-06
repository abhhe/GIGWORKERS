# KAAM-SETU — RozgaarSetu Feature Parity

**Date:** 2026-12-06

- **Parity Achieved:** Worker & Customer auth, Worker profiles & portfolios, Location-based search + Haversine `distanceKm`, Job posting/application/completion/reviews, Worker earnings ledger, Responsive layouts.
- **KAAM-SETU Differentiators Preserved:** QR Digital Worker ID (`DigitalIdCardPage.tsx`), `KaamScore` + Milestone Trust Badges, Trilingual `EN / HI / TE` + `VoiceInputButton` + `ReadAloudButton`, Explainable 7-factor matching with cold-start fairness boost, AI Site-Photo Defect-to-Job Assistant + deterministic fallback.
- **Intentionally Excluded:** Clerk auth, PostgreSQL migration, Razorpay online checkout (incompatible/unnecessary for KAAM-SETU's JWT + SQLite + local-wage architecture).
