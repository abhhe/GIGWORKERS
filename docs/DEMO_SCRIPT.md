# KAAM-SETU — Hackathon Demonstration Script

1. **Problem Statement:** India's informal skilled workers lack portable, verifiable proof of past work, while customers struggle to find reliable local tradespeople.
2. **KAAM-SETU Solution:** A digital identity, before/after project portfolio, QR Worker ID, explainable matching, and end-to-end employment platform.
3. **Worker Registration & Profile:** Register a new worker or sign in as sample worker (`ramesh.electrician@demo.kaamsetu.local`), open Worker Studio (`/worker/dashboard`), and use the Voice/Text Onboarding Assistant on Edit Profile.
4. **Portfolio & QR ID:** Create a project on `/worker/portfolio/new`, use the consent-gated Description Assistant (Approve & Use), upload Before/After photos, and view the printable QR Worker ID (`/worker/id-card`) + public URL (`/w/KS-W-0001`).
5. **Customer Discovery & NL Search:** Sign in as sample customer (`anita.contractor@demo.kaamsetu.local`), open `/workers`, enter *"I need an electrician in Hyderabad"* in the Smart Search bar, inspect extracted filters, compare workers side-by-side, and shortlist a worker.
6. **Job Posting & Application:** Post an Electrician job (`/customer/jobs/new`), switch to Worker to discover it on `/jobs` and apply.
7. **Hiring, Completion & Review:** In Customer Hub (`/customer/jobs/:id/applications`), inspect match explanation, click **Accept & Hire**, **Start Work**, confirm completion (two-party), and submit a genuine customer review.
8. **Admin Verification & Trust/Safety:** Sign in as `ADMIN`, inspect `/admin` metrics, review a worker verification request (`/admin/verifications`), inspect `/admin/complaints`, and view the immutable `/admin/audit-logs`.
9. **Impact & Honest Limitations:** Highlight transparent `KaamScore`, deterministic AI fallbacks, and disclose current limitations (no Admin MFA, local SQLite single-node persistence).
