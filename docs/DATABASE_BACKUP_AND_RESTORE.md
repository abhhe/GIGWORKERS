# KAAM-SETU — Database Backup & Restore Procedure

## 1. Automated Migrations
Always apply schema changes in production using non-destructive migrations:
```bash
cd backend
npx prisma migrate deploy
```
Never run `prisma migrate dev --force-reset` or `prisma db push --force-reset` in production.

## 2. SQLite Online Backup
Use SQLite's `.backup` command (safe while the server is running):
```bash
sqlite3 /var/data/kaamsetu.db ".backup '/var/data/backups/kaamsetu_$(date +%F_%H%M).db'"
```
Also back up `/var/data/uploads` and `/var/data/private_uploads` alongside the database snapshot.

## 3. Restore Procedure
1. Stop the backend service to prevent concurrent writes.
2. Copy the verified backup file over `/var/data/kaamsetu.db`.
3. Run `npx prisma migrate status` to confirm schema alignment.
4. Start the backend service and verify `GET /api/v1/health` returns `database: "connected"`.
