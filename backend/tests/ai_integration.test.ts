import { execSync } from 'child_process';
import path from 'path';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { callGeminiJson, getAiStatus } from '../src/services/ai.service';
import { prisma } from '../src/utils/db';

const HAS_REAL_GEMINI_KEY = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());

describe('AI Diagnostics, Provider Error Handling & Assistants', () => {
  let workerToken = '';
  let customerToken = '';
  let adminToken = '';

  beforeAll(async () => {
    execSync('npx prisma db push --force-reset --skip-generate', {
      cwd: path.resolve(__dirname, '..'),
      env: { ...process.env, DATABASE_URL: 'file:./prisma/test.db' },
      stdio: 'pipe',
    });

    const adminHash = await bcrypt.hash('AdminAI!123', 10);
    await prisma.user.create({
      data: {
        fullName: 'AI Admin',
        email: 'admin.ai@kaamsetu.local',
        passwordHash: adminHash,
        role: 'ADMIN',
        isActive: true,
      },
    });
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: 'admin.ai@kaamsetu.local',
      password: 'AdminAI!123',
    });
    adminToken = adminLogin.body.token;

    const wRes = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'AI Worker',
      email: 'worker.ai@example.com',
      password: 'Password123',
      profession: 'Electrician',
      city: 'Hyderabad',
    });
    workerToken = wRes.body.token;

    const cRes = await request(app).post('/api/v1/auth/register/customer').send({
      fullName: 'AI Customer',
      email: 'customer.ai@example.com',
      password: 'Password123',
      customerType: 'INDIVIDUAL',
      city: 'Hyderabad',
    });
    customerToken = cRes.body.token;
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await prisma.$disconnect();
  });

  it('GET /api/v1/ai/status reports safe status without exposing any secret key', async () => {
    const res = await request(app).get('/api/v1/ai/status');
    expect(res.status).toBe(200);
    expect(res.body.provider).toBe('google-gemini');
    expect(res.body.model).toBe(env.AI_MODEL);
    expect(res.body.apiKey).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('AIza');
  });

  it('Handles invalid key (401), unsupported model (404), rate limit (429), timeout, malformed JSON, and valid mocked AI response', async () => {
    const originalKey = env.GEMINI_API_KEY;
    env.GEMINI_API_KEY = 'mock-test-key-for-unit-test-only';

    try {
      // 401 Invalid Key
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { message: 'API key invalid' } }), { status: 401 })
      );
      const r401 = await callGeminiJson('sys', { a: 1 }, z.object({ ok: z.boolean() }));
      expect(r401).toBeNull();
      expect(getAiStatus().lastErrorCategory).toBe('INVALID_KEY');

      // 404 Model Not Found
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { message: 'Model not found' } }), { status: 404 })
      );
      const r404 = await callGeminiJson('sys', { a: 1 }, z.object({ ok: z.boolean() }));
      expect(r404).toBeNull();
      expect(getAiStatus().lastErrorCategory).toBe('MODEL_NOT_FOUND');

      // 429 Rate Limited
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ error: { message: 'Rate limit' } }), { status: 429 })
      );
      const r429 = await callGeminiJson('sys', { a: 1 }, z.object({ ok: z.boolean() }));
      expect(r429).toBeNull();
      expect(getAiStatus().lastErrorCategory).toBe('RATE_LIMITED');
      vi.restoreAllMocks();

      // Timeout (AbortError)
      const abortErr = new Error('The operation was aborted');
      abortErr.name = 'AbortError';
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(abortErr);
      const rTimeout = await callGeminiJson('sys', { a: 1 }, z.object({ ok: z.boolean() }));
      expect(rTimeout).toBeNull();
      expect(getAiStatus().lastErrorCategory).toBe('TIMEOUT');
      vi.restoreAllMocks();

      // Malformed JSON
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(
          JSON.stringify({ candidates: [{ content: { parts: [{ text: 'not-json' }] } }] }),
          { status: 200 }
        )
      );
      const rMalformed = await callGeminiJson('sys', { a: 1 }, z.object({ ok: z.boolean() }));
      expect(rMalformed).toBeNull();
      expect(getAiStatus().lastErrorCategory).toBe('MALFORMED_RESPONSE');

      // Valid Mocked AI Response
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(
          JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }),
          { status: 200 }
        )
      );
      const rOk = await callGeminiJson('sys', { a: 1 }, z.object({ ok: z.boolean() }));
      expect(rOk).toEqual({ ok: true });
      expect(getAiStatus().lastErrorCategory).toBe('NONE');
    } finally {
      env.GEMINI_API_KEY = originalKey;
      vi.restoreAllMocks();
    }
  });

  it('AI Job Description Assistant (CUSTOMER only) & Worker Assistant (WORKER only) enforce RBAC and work with fallback', async () => {
    const jobDescForbidden = await request(app)
      .post('/api/v1/ai/job-description')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        title: 'Wiring Fix',
        tradeCategory: 'Electrician',
        city: 'Hyderabad',
        rawRequirements: 'Fix 2 switches',
        consentConfirmed: true,
      });
    expect(jobDescForbidden.status).toBe(403);

    const jobDescOk = await request(app)
      .post('/api/v1/ai/job-description')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        title: 'Wiring Fix',
        tradeCategory: 'Electrician',
        city: 'Hyderabad',
        rawRequirements: 'Fix 2 switches and check MCB',
        consentConfirmed: true,
      });
    expect(jobDescOk.status).toBe(200);
    expect(jobDescOk.body.suggestedDescription).toContain('Fix 2 switches');

    const workerAstForbidden = await request(app)
      .post('/api/v1/ai/worker-assistant')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ question: 'How do I get my QR ID?' });
    expect(workerAstForbidden.status).toBe(403);

    const workerAstOk = await request(app)
      .post('/api/v1/ai/worker-assistant')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ question: 'How do I get my QR ID?' });
    expect(workerAstOk.status).toBe(200);
    expect(workerAstOk.body.answer).toContain('QR');

    // Admin status test endpoint requires ADMIN
    const adminTestForbidden = await request(app)
      .post('/api/v1/ai/status/test')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(adminTestForbidden.status).toBe(403);

    const adminTestOk = await request(app)
      .post('/api/v1/ai/status/test')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminTestOk.status).toBe(200);
  });

  describe.runIf(HAS_REAL_GEMINI_KEY)('Real Gemini Provider Connectivity (requires GEMINI_API_KEY)', () => {
    it('Connects to live Gemini API and returns valid structured JSON', async () => {
      const res = await request(app)
        .post('/api/v1/ai/status/test')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.mode).toBe('ai');
    });
  });
});
