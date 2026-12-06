# KAAM-SETU — Worker Verification Workflow

## 1. Verification States
- `UNVERIFIED` / `NOT_SUBMITTED`: Worker has not submitted verification documents.
- `PENDING`: Worker submitted a verification request (`POST /api/v1/workers/me/verifications`). Uploading a document **never** auto-verifies the worker.
- `UNDER_REVIEW`: Administrator has picked up the request for review.
- `ADDITIONAL_INFORMATION_REQUIRED`: Administrator requested clearer or additional information.
- `APPROVED` (sets `WorkerProfile.verificationStatus = "VERIFIED"`): Administrator verified the submitted identity/document against `checkedItems`.
- `REJECTED`: Administrator rejected the request with `reviewNotes`.

## 2. Valid Transitions
- `PENDING` → `UNDER_REVIEW` | `ADDITIONAL_INFORMATION_REQUIRED` | `APPROVED` | `REJECTED`
- `UNDER_REVIEW` → `ADDITIONAL_INFORMATION_REQUIRED` | `APPROVED` | `REJECTED`
- `ADDITIONAL_INFORMATION_REQUIRED` → `UNDER_REVIEW` | `APPROVED` | `REJECTED`

## 3. Safeguards & Limitations
- Verification documents are stored in `backend/private_uploads/` (not served publicly) and streamed only to `ADMIN` via `GET /api/v1/admin/verifications/:id/document`.
- Document review confirms only what was checked (`checkedItems`); it does not certify trade competence or government-authority integration.
- Every state change is preserved in `VerificationHistory` and `AuditLog`.
