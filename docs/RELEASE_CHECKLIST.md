# KAAM-SETU — Release Checklist

- [x] `backend/npm test` passes (45/45 tests across 7 suites)
- [x] `backend/npm run typecheck` and `npm run build` pass (0 errors)
- [x] `frontend/npm run build` passes (0 errors, main chunk < 300 kB)
- [x] `.gitignore` excludes `node_modules/`, `dist/`, `*.db`, `.env`, `uploads/*`, `private_uploads/*`
- [x] `.env.example` files present in `backend/` and `frontend/` with zero real secrets
- [x] GitHub Actions CI workflow (`.github/workflows/ci.yml`) configured
- [x] `render.yaml` blueprint configured with persistent disk and health check `/api/v1/health`
- [ ] Public cloud deployment URLs provisioned and smoke-tested (requires connecting GitHub repo to Render/Vercel)
