# KAAM-SETU — Administration Module

## 1. Overview
The Administration Module (`/admin` frontend routes and `/api/v1/admin/*` backend endpoints) provides authorized `ADMIN` users with real, database-backed operational tools for verification, complaint/dispute handling, moderation, user management, and immutable audit logging.

## 2. Admin Capabilities
- **Dashboard (`/admin`, `GET /api/v1/admin/stats`):** Real-time counts of workers, customers, pending/approved/rejected verifications, active/completed jobs, pending applications, open complaints, disputed jobs, and recent audit activity with optional `from`/`to` date filtering.
- **Verification Queue (`/admin/verifications`):** Inspect worker verification submissions, stream private verification documents (`GET /api/v1/admin/verifications/:id/document`), and transition requests with mandatory review notes.
- **Complaints & Disputes (`/admin/complaints`):** View complaints and `DISPUTED` jobs, add internal admin notes (hidden from ordinary users), and record public resolution notes.
- **Content Moderation (`/admin/moderation`):** Review reported reviews and hidden jobs, hide/restore content with mandatory reasons, and view `ModerationAction` history.
- **Users & Marketplace (`/admin/users`):** Search/filter users, restrict or reactivate accounts (`PATCH /api/v1/admin/users/:id/status`), and moderate jobs.
- **Audit Logs (`/admin/audit-logs`):** Read-only, paginated, filterable view of `AuditLog` entries.
