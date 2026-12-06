const crypto = require('crypto');
const { execSync } = require('child_process');
const path = require('path');

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'file:./dev.db';
}
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
}

const cwd = path.resolve(__dirname, '..');

try {
  execSync('npx prisma db push --skip-generate', { cwd, stdio: 'inherit', env: process.env });
} catch (err) {
  console.error('Warning: prisma db push failed:', err.message);
}

try {
  execSync('npx tsx prisma/seed.ts', { cwd, stdio: 'inherit', env: process.env });
} catch (err) {
  console.error('Warning: prisma seed skipped/failed:', err.message);
}

require('../dist/server.js');
