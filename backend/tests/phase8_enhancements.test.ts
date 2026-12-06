import { execSync } from 'child_process';
import path from 'path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { evaluateWorkerMatch } from '../src/services/matching.service';
import { distanceKm } from '../src/utils/location';
import { prisma } from '../src/utils/db';

const JPEG_MAGIC_BUFFER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01,
]);

describe('Phase 8 — Reference Enhancements (Fairness, Earnings, Badges, Location & Vision)', () => {
  let workerToken = '';
  let customerToken = '';
  let workerCode = '';

  beforeAll(async () => {
    execSync('npx prisma db push --force-reset --skip-generate', {
      cwd: path.resolve(__dirname, '..'),
      env: { ...process.env, DATABASE_URL: 'file:./prisma/test.db' },
      stdio: 'pipe',
    });

    const wRes = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Phase8 Worker',
      email: 'p8worker@example.com',
      password: 'Password123',
      profession: 'Plumber',
      city: 'Hyderabad',
      experienceYears: 3,
    });
    workerToken = wRes.body.token;
    const meRes = await request(app)
      .get('/api/v1/workers/me/dashboard')
      .set('Authorization', `Bearer ${workerToken}`);
    workerCode = meRes.body.workerCode;

    const cRes = await request(app).post('/api/v1/auth/register/customer').send({
      fullName: 'Phase8 Customer',
      email: 'p8cust@example.com',
      password: 'Password123',
      customerType: 'INDIVIDUAL',
      city: 'Hyderabad',
    });
    customerToken = cRes.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1. Cold-start fairness boost awards 6/10 baseline to verified/portfolio workers with 0 reviews', () => {
    const baseWorker = {
      profession: 'Plumber',
      skills: ['Pipe Fitting'],
      specializations: [],
      city: 'Hyderabad',
      area: 'Madhapur',
      state: 'Telangana',
      experienceYears: 3,
      availabilityStatus: 'AVAILABLE',
      verificationStatus: 'UNVERIFIED',
      averageRating: null,
      reviewCount: 0,
      portfolioCount: 0,
    };

    const unverifiedResult = evaluateWorkerMatch(baseWorker, { profession: 'Plumber', city: 'Hyderabad' });
    const boostedResult = evaluateWorkerMatch(
      { ...baseWorker, verificationStatus: 'VERIFIED', portfolioCount: 1 },
      { profession: 'Plumber', city: 'Hyderabad' }
    );

    expect(unverifiedResult.breakdown.reputation).toBe(5);
    expect(boostedResult.breakdown.reputation).toBe(6);
  });

  it('2. Haversine distanceKm and nearest worker search work accurately', async () => {
    // Hyderabad (17.3850, 78.4867) to Secunderabad (~7-8 km)
    const d = distanceKm({ lat: 17.385, lng: 78.4867 }, { lat: 17.4399, lng: 78.4983 });
    expect(d).toBeGreaterThan(5);
    expect(d).toBeLessThan(10);

    await request(app)
      .put('/api/v1/workers/me')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ latitude: 17.4399, longitude: 78.4983 });

    const searchRes = await request(app).get(
      '/api/v1/workers/search?lat=17.3850&lng=78.4867&sort=nearest&limit=10'
    );
    expect(searchRes.status).toBe(200);
    const found = searchRes.body.items.find((w: { workerCode: string }) => w.workerCode === workerCode);
    expect(found).toBeDefined();
    expect(found.distanceKm).toBeGreaterThan(5);
    expect(found.distanceKm).toBeLessThan(10);
  });

  it('3. Worker earnings endpoint aggregates completed assignments and dashboard returns badges', async () => {
    const wp = await prisma.workerProfile.findUnique({ where: { workerCode } });
    expect(wp).toBeTruthy();

    const earnRes = await request(app)
      .get('/api/v1/workers/me/earnings')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(earnRes.status).toBe(200);
    expect(earnRes.body).toHaveProperty('totalEarnings');
    expect(earnRes.body).toHaveProperty('entries');

    const forbiddenEarn = await request(app)
      .get('/api/v1/workers/me/earnings')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(forbiddenEarn.status).toBe(403);

    const dashRes = await request(app)
      .get('/api/v1/workers/me/dashboard')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(dashRes.status).toBe(200);
    expect(Array.isArray(dashRes.body.badges)).toBe(true);
  });

  it('4. AI site-photo analyze-issue enforces CUSTOMER RBAC, magic-byte check, and safe fallback', async () => {
    const workerForbidden = await request(app)
      .post('/api/v1/ai/analyze-issue')
      .set('Authorization', `Bearer ${workerToken}`)
      .attach('image', JPEG_MAGIC_BUFFER, { filename: 'pipe.jpg', contentType: 'image/jpeg' });
    expect(workerForbidden.status).toBe(403);

    const badMagic = await request(app)
      .post('/api/v1/ai/analyze-issue')
      .set('Authorization', `Bearer ${customerToken}`)
      .attach('image', Buffer.from('NOT_A_REAL_IMAGE_123456'), {
        filename: 'fake.jpg',
        contentType: 'image/jpeg',
      });
    expect(badMagic.status).toBe(400);

    const okRes = await request(app)
      .post('/api/v1/ai/analyze-issue')
      .set('Authorization', `Bearer ${customerToken}`)
      .field('note', 'Urgent leaking bathroom pipe')
      .attach('image', JPEG_MAGIC_BUFFER, { filename: 'leak.jpg', contentType: 'image/jpeg' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.tradeCategory).toBe('Plumber');
    expect(okRes.body.urgency).toBe('IMMEDIATE');
    expect(['ai', 'deterministic']).toContain(okRes.body.mode);
  });
});
