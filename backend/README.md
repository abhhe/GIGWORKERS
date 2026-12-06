# KAAM-SETU Backend

Express + TypeScript + Prisma + SQLite REST API for KAAM-SETU.

## Setup

```bash
cd backend
npm install
cp .env.example .env
```

Update `.env` with a strong `JWT_SECRET` (at least 16 characters; 32+ recommended).

## Database Migrations & Seed

```bash
npx prisma migrate dev
npm run prisma:seed
```

## Running the Server

```bash
# Development (watch mode)
npm run dev

# Production build & start
npm run build
npm start
```

## API Documentation

Once the server is running (default port `4000`):
- HTML Docs: `http://localhost:4000/api/v1/docs`
- OpenAPI JSON: `http://localhost:4000/api/v1/docs.json`
- Health Check: `http://localhost:4000/health` and `http://localhost:4000/api/v1/health`

## Running Tests

Tests run against an isolated SQLite database (`prisma/test.db`) and do not modify `prisma/dev.db`:

```bash
npm test
npm run typecheck
```
