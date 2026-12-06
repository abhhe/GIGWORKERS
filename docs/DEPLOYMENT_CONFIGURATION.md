# KAAM-SETU — Deployment Configuration

**Date:** 2026-12-06

## Recommended Architecture (No Stack Replacement)
- **Backend (Render / Railway / Fly.io Node Service):**
  - Root Directory: `backend`
  - Build Command: `npm install && npx prisma generate && npm run build`
  - Start Command: `npx prisma db push && npm start`
  - Health Check Path: `/api/v1/health`
  - Persistent Disk: Mount `/app/prisma` (for SQLite `dev.db`) and `/app/uploads` (for portfolio/profile media) if using SQLite, or switch `DATABASE_URL` to PostgreSQL.
- **Frontend (Vercel / Netlify Static Site):**
  - Root Directory: `frontend`
  - Build Command: `npm install && npm run build`
  - Output Directory: `dist`
  - SPA Rewrite: Route `/*` -> `/index.html` (`200`)
  - Env: `VITE_API_BASE_URL=https://<your-backend-domain>`
