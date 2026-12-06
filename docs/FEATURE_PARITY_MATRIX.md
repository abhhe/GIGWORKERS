# KAAM-SETU — Feature Parity Matrix (vs. RozgaarSetu)

**Date:** 2026-12-06

| Feature | RozgaarSetu | KAAM-SETU | Status |
| :--- | :--- | :--- | :--- |
| **Worker Profile & Portfolio** | `PreviousWork` gallery | `PortfolioProject` + `ProjectMedia` (images + MP4/WebM video + `BEFORE`/`AFTER`) | **Complete (Superior)** |
| **QR Digital Worker ID** | Public slug page | `DigitalIdCardPage.tsx` (`KS-W-...` + QR + Milestone Badges) | **Complete (Superior)** |
| **Location-Based Discovery** | Nominatim + Haversine + Leaflet | Nominatim `/location/geocode` & `/reverse` + Haversine `distanceKm` + `Nearest First` | **Complete (No map pins)** |
| **Worker Earnings Ledger** | Monthly earnings + history | `/api/v1/workers/me/earnings` + Dashboard card | **Complete** |
| **Job Lifecycle & Reviews** | Status machine + 1-5 star review | Multi-worker `JobAssignment` + `JobCompletion` + per-assignment `Review` | **Complete** |
| **Voice & Multilingual** | English | `en` / `hi` / `te` + `VoiceInputButton` (STT) + `ReadAloudButton` (TTS) | **Complete (Superior)** |
| **AI Assistance** | None | NL Search, Voice-to-Profile, Photo-to-Job, Portfolio/Job Drafts + Fallback | **Complete (Fallback active)** |
