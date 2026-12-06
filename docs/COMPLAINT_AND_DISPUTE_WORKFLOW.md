# KAAM-SETU — Complaint & Dispute Workflow

## 1. Complaint States
- `OPEN` → `UNDER_REVIEW` | `WAITING_FOR_INFORMATION` | `RESOLVED` | `REJECTED` | `CLOSED`
- `UNDER_REVIEW` → `WAITING_FOR_INFORMATION` | `RESOLVED` | `REJECTED` | `CLOSED`
- `WAITING_FOR_INFORMATION` → `UNDER_REVIEW` | `RESOLVED` | `REJECTED` | `CLOSED`
- `RESOLVED` | `REJECTED` → `CLOSED`

## 2. Privacy & Access Rules
- Workers and Customers can submit complaints via `POST /api/v1/complaints` and view only their own complaints via `GET /api/v1/complaints/me`.
- `internalNotes` and `ComplaintHistory` rows marked `isInternal = true` are strictly excluded from user-facing API responses.
- Complaints and disputes are never decided automatically by AI; an administrator reviews and records resolution details.
- Active job disputes (`Job.workStatus = "DISPUTED"`) are surfaced in `GET /api/v1/admin/disputes`.
