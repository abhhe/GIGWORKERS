import { execSync } from 'child_process';
import path from 'path';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/utils/db';

describe('Phase 7 — End-to-End Cross-Role Journey & Regression Suite', () => {
  let adminToken = '';
  let workerToken = '';
  let workerCode = '';
  let customerToken = '';
  let projectId = '';
  let jobId = '';
  let applicationId = '';
  let reviewId = '';

  beforeAll(async () => {
    execSync('npx prisma db push --force-reset --skip-generate', {
      cwd: path.resolve(__dirname, '..'),
      env: { ...process.env, DATABASE_URL: 'file:./prisma/test.db' },
      stdio: 'pipe',
    });

    const adminHash = await bcrypt.hash('AdminE2E!123', 10);
    await prisma.user.create({
      data: {
        fullName: 'E2E Admin',
        email: 'admin.e2e@kaamsetu.local',
        passwordHash: adminHash,
        role: 'ADMIN',
        isActive: true,
      },
    });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: 'admin.e2e@kaamsetu.local',
      password: 'AdminE2E!123',
    });
    adminToken = adminLogin.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('Full E2E Journey + ISSUE-001 Regression (Moderation hides projects & reviews everywhere)', async () => {
    // 1. Worker registers, updates profile, adds skill, creates portfolio project
    const wReg = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Deepak Electrician',
      email: 'deepak.e2e@example.com',
      password: 'Password123',
      profession: 'Electrician',
      city: 'Hyderabad',
      area: 'Madhapur',
      experienceYears: 5,
    });
    expect(wReg.status).toBe(201);
    workerToken = wReg.body.token;
    workerCode = wReg.body.workerProfile.workerCode;

    await request(app)
      .post('/api/v1/workers/me/skills')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ name: 'House Wiring', yearsUsed: 5 });

    const projRes = await request(app)
      .post('/api/v1/workers/me/projects')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        title: 'Villa Electrical Setup',
        category: 'Electrician',
        description: 'Complete villa wiring and distribution panel setup.',
      });
    expect(projRes.status).toBe(201);
    projectId = projRes.body.project.id;

    // 2. Worker requests verification -> Admin approves
    const vrRes = await request(app)
      .post('/api/v1/workers/me/verifications')
      .set('Authorization', `Bearer ${workerToken}`)
      .field('documentType', 'Aadhaar Masked')
      .field('notes', 'E2E check');
    expect(vrRes.status).toBe(201);

    const approveRes = await request(app)
      .patch(`/api/v1/admin/verifications/${vrRes.body.verificationRequest.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED', reviewNotes: 'Verified ID', checkedItems: 'Name & Photo' });
    expect(approveRes.status).toBe(200);

    // 3. Customer registers, parses NL search, searches, shortlists, posts job
    const cReg = await request(app).post('/api/v1/auth/register/customer').send({
      fullName: 'Sunita Builder',
      email: 'sunita.e2e@example.com',
      password: 'Password123',
      customerType: 'CONTRACTOR',
      city: 'Hyderabad',
    });
    expect(cReg.status).toBe(201);
    customerToken = cReg.body.token;

    const nlRes = await request(app)
      .post('/api/v1/ai/parse-search')
      .send({ query: 'Need an electrician in Hyderabad for wiring' });
    expect(nlRes.status).toBe(200);
    expect(nlRes.body.filters.profession).toBe('Electrician');

    const searchRes = await request(app).get(
      `/api/v1/workers/search?profession=${nlRes.body.filters.profession}&city=${nlRes.body.filters.city}&verifiedOnly=true`
    );
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.items).toHaveLength(1);
    expect(searchRes.body.items[0].workerCode).toBe(workerCode);

    await request(app)
      .post('/api/v1/customers/me/shortlist')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ workerCode });

    const jobRes = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        title: 'Office Rewiring',
        description: 'Need experienced electrician for office rewiring.',
        tradeCategory: 'Electrician',
        requiredSkills: ['House Wiring'],
        city: 'Hyderabad',
      });
    expect(jobRes.status).toBe(201);
    jobId = jobRes.body.job.id;

    // 4. Worker applies -> Customer accepts -> Work starts -> Completion -> Review
    const applyRes = await request(app)
      .post(`/api/v1/jobs/${jobId}/applications`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ coverNote: 'Available immediately for office rewiring.' });
    expect(applyRes.status).toBe(201);
    applicationId = applyRes.body.application.id;

    const acceptRes = await request(app)
      .post(`/api/v1/applications/${applicationId}/accept`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(acceptRes.status).toBe(200);

    await request(app)
      .post(`/api/v1/jobs/${jobId}/start`)
      .set('Authorization', `Bearer ${customerToken}`);
    await request(app)
      .post(`/api/v1/jobs/${jobId}/completion-request`)
      .set('Authorization', `Bearer ${workerToken}`);
    await request(app)
      .post(`/api/v1/jobs/${jobId}/completion-confirm`)
      .set('Authorization', `Bearer ${customerToken}`);

    const revRes = await request(app)
      .post(`/api/v1/jobs/${jobId}/reviews`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5, comment: 'Great work on office rewiring.' });
    expect(revRes.status).toBe(201);
    reviewId = revRes.body.review.id;

    // 5. ISSUE-001 Regression: Admin hides project & review -> both disappear from all public endpoints
    await request(app)
      .patch(`/api/v1/admin/projects/${projectId}/moderate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isHidden: true, reason: 'Moderation test' });

    await request(app)
      .patch(`/api/v1/admin/reviews/${reviewId}/moderate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isHidden: true, reason: 'Moderation test' });

    const pubProfile = await request(app).get(`/api/v1/workers/${workerCode}/public`);
    expect(pubProfile.status).toBe(200);
    expect(pubProfile.body.portfolioProjects).toHaveLength(0);
    expect(pubProfile.body.reviews).toHaveLength(0);
    expect(pubProfile.body.reviewCount).toBe(0);

    const pubReviews = await request(app).get(`/api/v1/workers/${workerCode}/reviews`);
    expect(pubReviews.body.items).toHaveLength(0);

    const pubPortfolio = await request(app).get(`/api/v1/workers/${workerCode}/portfolio`);
    expect(pubPortfolio.body.items).toHaveLength(0);

    const searchAfterMod = await request(app).get(`/api/v1/workers/search?city=Hyderabad`);
    expect(searchAfterMod.body.items[0].portfolioCount).toBe(0);
    expect(searchAfterMod.body.items[0].reviewCount).toBe(0);
  });
});
