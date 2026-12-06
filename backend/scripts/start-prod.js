const crypto = require('crypto');
const fs = require('fs');
const { execSync } = require('child_process');
const path = require('path');

const PERSISTENT_DIR = '/var/data';
const PERSISTENT_DB_PATH = '/var/data/kaam-setu.db';

if (!process.env.DATABASE_URL) {
  if (fs.existsSync(PERSISTENT_DIR)) {
    process.env.DATABASE_URL = `file:${PERSISTENT_DB_PATH}`;
    console.log(`[KAAM-SETU] Using persistent SQLite disk at ${PERSISTENT_DB_PATH}`);
  } else {
    if (process.env.RENDER === 'true' || process.env.NODE_ENV === 'production') {
      console.warn(
        '[KAAM-SETU] WARNING: /var/data persistent disk is not mounted. Render Free tier uses an ephemeral filesystem; data will reset on redeploy. Mount a persistent disk at /var/data on a paid plan for production persistence.'
      );
    }
    process.env.DATABASE_URL = 'file:./dev.db';
  }
}

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
}

const cwd = path.resolve(__dirname, '..');

try {
  execSync('npx prisma db push --skip-generate', { cwd, stdio: 'inherit', env: process.env });
} catch (err) {
  console.error('Database schema sync failed:', err.message);
  process.exit(1);
}

try {
  execSync('npx tsx prisma/seed.ts', { cwd, stdio: 'inherit', env: process.env });
} catch (err) {
  console.error('Warning: prisma seed skipped/failed:', err.message);
}

require('../dist/server.js');
