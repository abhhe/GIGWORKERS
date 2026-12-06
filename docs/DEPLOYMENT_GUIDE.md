# KAAM-SETU — Deployment Guide

## 1. Recommended Free/Low-Cost Architecture
- **Backend:** Render Web Service (`render.yaml` included) with a mounted Persistent Disk (`/var/data`) for SQLite (`file:/var/data/kaamsetu.db`) and uploaded media.
- **Frontend:** Vercel or Render Static Site (`frontend/`, build command `npm ci && npm run build`, output `dist/`).

## 2. Backend Deployment (Render)
1. Push repository to GitHub (verify `.env`, `node_modules/`, and `*.db` are ignored).
2. In Render, create a **Blueprint** from `render.yaml` (or Web Service with `rootDir: backend`).
3. Set environment variables:
   - `NODE_ENV=production`
   - `JWT_SECRET` (auto-generated 32+ char secret)
   - `CORS_ORIGIN=https://<your-frontend-domain>`
   - `PUBLIC_APP_URL=https://<your-frontend-domain>`
   - `DATABASE_URL=file:/var/data/kaamsetu.db`
   - `GEMINI_API_KEY` (optional)
4. Verify `GET https://<your-backend-domain>/api/v1/health` returns `200 OK` with `{"status":"ok","database":"connected"}`.

## 3. Frontend Deployment (Vercel / Static Host)
1. Set Root Directory to `frontend`.
2. Build Command: `npm ci && npm run build`.
3. Output Directory: `dist`.
4. Set Environment Variable: `VITE_API_BASE_URL=https://<your-backend-domain>`.
5. Add SPA rewrite rule (`/* -> /index.html`) so deep links (`/w/:workerCode`, `/worker/dashboard`) resolve cleanly.

## 4. Free-Tier Limitations
- Free web services sleep after 15 minutes of inactivity (cold starts ~30–50s).
- SQLite on a single persistent disk supports single-instance deployments only; scale-out requires PostgreSQL.
