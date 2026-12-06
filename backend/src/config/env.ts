import crypto from 'crypto';
import fs from 'fs';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const defaultDbUrl = fs.existsSync('/var/data')
  ? 'file:/var/data/kaam-setu.db'
  : 'file:./dev.db';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = defaultDbUrl;
}

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET =
    process.env.NODE_ENV === 'test'
      ? 'kaam-setu-test-jwt-secret-key-32-chars'
      : crypto.randomBytes(32).toString('hex');
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  PUBLIC_APP_URL: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  GEMINI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default('gemini-2.0-flash'),
  AI_TIMEOUT_MS: z.coerce.number().int().min(500).max(30000).default(8000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

if (
  parsed.data.NODE_ENV === 'production' &&
  (parsed.data.JWT_SECRET.includes('replace-with') || parsed.data.JWT_SECRET.includes('local-dev'))
) {
  console.error('Refusing to start in production with a placeholder/development JWT_SECRET');
  process.exit(1);
}

export const env = {
  ...parsed.data,
  IS_PERSISTENT_DISK: fs.existsSync('/var/data'),
  CORS_ORIGINS: parsed.data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
