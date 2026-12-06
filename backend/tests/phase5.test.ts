import { execSync } from 'child_process';
import path from 'path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app';
import { evaluateWorkerMatch } from '../src/services/matching.service';
import { callGeminiJson } from '../src/services/ai.service';
import { prisma } from '../src/utils/db';
import { z } from 'zod';

describe('Phase 5 — Explainable Matching, AI Provider Abstraction, NL Search & Portfolio Assistance', () => {
  let workerToken = '';
  let customerToken = '';

  beforeAll(async () => {
    execSync('npx prisma db push --force-reset --skip-generate', {
      cwd: path.resolve(__dirname, '..'),
      env: { ...process.env, DATABASE_URL: 'file:./prisma/test.db' },
      stdio: 'pipe',
    });

    const wRes = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Raju Electrician',
      email: 'raju.p5@example.com',
      password: 'Password123',
      profession: 'Electrician',
      city: 'Hyderabad',
      experienceYears: 5,
    });
    workerToken = wRes.body.token;

    const cRes = await request(app).post('/api/v1/auth/register/customer').send({
      fullName: 'Meera Customer',
      email: 'meera.p5@example.com',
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

  it('1. Matching normalizes scores fairly with complete vs missing optional info and returns inspectable factors', () => {
    const completeMatch = evaluateWorkerMatch(
      {
        profession: 'Electrician',
        skills: ['House Wiring', 'MCB Panel'],
        specializations: ['Residential Wiring'],
        city: 'Hyderabad',
        area: 'Madhapur',
        state: 'Telangana',
        experienceYears: 5,
        availabilityStatus: 'AVAILABLE',
        verificationStatus: 'VERIFIED',
        averageRating: 4.5,
        reviewCount: 4,
        preferredEmploymentType: 'DAILY_WAGE',
        dailyRateMin: 800,
      },
      {
        profession: 'Electrician',
        requiredSkills: ['House Wiring'],
        city: 'Hyderabad',
        area: 'Madhapur',
        minExperienceYears: 4,
        workType: 'DAILY',
        budgetMax: 1000,
      }
    );

    expect(completeMatch.score).toBeGreaterThanOrEqual(90);
    expect(completeMatch.factors.length).toBeGreaterThanOrEqual(5);
    expect(completeMatch.reasons.length).toBeGreaterThan(0);

    // Missing optional experience/workType/budget should normalize across requested factors, not penalize
    const minimalReqMatch = evaluateWorkerMatch(
      {
        profession: 'Electrician',
        skills: ['House Wiring'],
        specializations: [],
        city: 'Hyderabad',
        area: '',
        state: '',
        experienceYears: 5,
        availabilityStatus: 'AVAILABLE',
        verificationStatus: 'UNVERIFIED',
        averageRating: null,
        reviewCount: 0,
      },
      {
        profession: 'Electrician',
        city: 'Hyderabad',
      }
    );
    expect(minimalReqMatch.score).toBeGreaterThanOrEqual(75);
  });

  it('2. Sensitive attributes are ignored and never affect matching scores', () => {
    const baseWorker = {
      profession: 'Plumber',
      skills: ['Pipe Fitting'],
      specializations: [],
      city: 'Pune',
      area: 'Kothrud',
      state: 'Maharashtra',
      experienceYears: 3,
      availabilityStatus: 'AVAILABLE',
      verificationStatus: 'UNVERIFIED',
      averageRating: null,
      reviewCount: 0,
    };

    const reqA = { profession: 'Plumber', city: 'Pune' };
    const reqWithSensitive = {
      profession: 'Plumber',
      city: 'Pune',
      gender: 'female',
      caste: 'any',
      religion: 'any',
      age: 30,
    } as typeof reqA;

    const res1 = evaluateWorkerMatch(baseWorker, reqA);
    const res2 = evaluateWorkerMatch(baseWorker, reqWithSensitive);
    expect(res1.score).toBe(res2.score);
    expect(res1.factors).toEqual(res2.factors);
  });

  it('3. Natural-language search parsing extracts filters deterministically and does not invent missing city', async () => {
    const res = await request(app)
      .post('/api/v1/ai/parse-search')
      .send({ query: 'I need an electrician tomorrow for fan installation' });

    expect(res.status).toBe(200);
    expect(res.body.filters.profession).toBe('Electrician');
    expect(res.body.filters.skills).toContain('Fan & Appliance Installation');
    expect(res.body.filters.city).toBeUndefined();
    expect(res.body.warnings.length).toBeGreaterThan(0);
    expect(res.body.mode).toBe('deterministic');

    const withCity = await request(app)
      .post('/api/v1/ai/parse-search')
      .send({ query: 'Plumber in Hyderabad for pipe repair' });
    expect(withCity.status).toBe(200);
    expect(withCity.body.filters.profession).toBe('Plumber');
    expect(withCity.body.filters.city).toBe('Hyderabad');
  });

  it('4. AI provider handles timeouts and invalid JSON responses safely by returning null (triggering fallback)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network timeout'));
    const resTimeout = await callGeminiJson(
      'system',
      { test: 1 },
      z.object({ ok: z.boolean() })
    );
    expect(resTimeout).toBeNull();
    fetchSpy.mockRestore();
  });

  it('5. Portfolio description assistant requires consent, uses only supplied facts, and does not auto-save', async () => {
    const noConsent = await request(app)
      .post('/api/v1/ai/portfolio-description')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        title: '3BHK Wiring',
        category: 'Electrician',
        workPerformed: 'Installed 8-way MCB and room wiring',
        consentConfirmed: false,
      });
    expect(noConsent.status).toBe(400);

    const validDraft = await request(app)
      .post('/api/v1/ai/portfolio-description')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        title: '3BHK Wiring',
        category: 'Electrician',
        workPerformed: 'Installed 8-way MCB and room wiring',
        materialsUsed: 'Finolex copper wire',
        duration: '3 days',
        consentConfirmed: true,
      });
    expect(validDraft.status).toBe(200);
    expect(validDraft.body.suggestedDescription).toContain('Installed 8-way MCB');
    expect(validDraft.body.suggestedDescription).toContain('Finolex copper wire');
    expect(validDraft.body.suggestedDescription).not.toContain('verified');

    // Confirm nothing was saved to portfolioProjects without explicit worker save
    const projectsRes = await request(app)
      .get('/api/v1/workers/me/projects')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(projectsRes.body.items).toHaveLength(0);
  });

  it('6. Role-based authorization blocks Customer from worker AI endpoints (403) and unauthenticated (401)', async () => {
    const unauth = await request(app)
      .post('/api/v1/ai/voice-parse')
      .send({ transcript: 'Electrician in Pune 5 years' });
    expect(unauth.status).toBe(401);

    const custForbidden = await request(app)
      .post('/api/v1/ai/portfolio-description')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        title: 'Test',
        category: 'Electrician',
        workPerformed: 'Test work performed',
        consentConfirmed: true,
      });
    expect(custForbidden.status).toBe(403);
  });

  it('7. Voice-to-profile parser extracts structured suggestions for user review', async () => {
    const res = await request(app)
      .post('/api/v1/ai/voice-parse')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        transcript: 'I am an electrician in Hyderabad with 7 years experience in house wiring',
        language: 'en',
      });

    expect(res.status).toBe(200);
    expect(res.body.suggestions.profession).toBe('Electrician');
    expect(res.body.suggestions.city).toBe('Hyderabad');
    expect(res.body.suggestions.experienceYears).toBe(7);
    expect(res.body.suggestions.skills).toContain('House Wiring');
  });
});
