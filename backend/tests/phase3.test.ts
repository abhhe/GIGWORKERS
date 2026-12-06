import { execSync } from 'child_process';
import path from 'path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/utils/db';

describe('Phase 3 — Customer Portal, Worker Discovery, Matching, Shortlist & Enquiries', () => {
  let customerToken = '';
  let worker1Token = '';
  let worker1Code = '';
  let worker2Code = '';

  beforeAll(async () => {
    execSync('npx prisma db push --force-reset --skip-generate', {
      cwd: path.resolve(__dirname, '..'),
      env: { ...process.env, DATABASE_URL: 'file:./prisma/test.db' },
      stdio: 'pipe',
    });

    // Register Customer
    const custRes = await request(app).post('/api/v1/auth/register/customer').send({
      fullName: 'Anita Contractor',
      email: 'anita.p3@example.com',
      phone: '9222222221',
      password: 'Password123',
      customerType: 'CONTRACTOR',
      city: 'Hyderabad',
      area: 'Gachibowli',
    });
    customerToken = custRes.body.token;

    // Register Worker 1 (Electrician, Hyderabad, 6 yrs, AVAILABLE, with skill + portfolio)
    const w1Res = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Ramesh Electrician',
      email: 'ramesh.p3@example.com',
      phone: '9222222222',
      password: 'Password123',
      profession: 'Electrician',
      city: 'Hyderabad',
      area: 'Madhapur',
      experienceYears: 6,
    });
    worker1Token = w1Res.body.token;
    worker1Code = w1Res.body.workerProfile.workerCode;

    await request(app)
      .put('/api/v1/workers/me')
      .set('Authorization', `Bearer ${worker1Token}`)
      .send({
        state: 'Telangana',
        availabilityStatus: 'AVAILABLE',
        showPhonePublicly: false,
        showEmailPublicly: false,
        publicLocationLevel: 'CITY_ONLY',
      });

    await request(app)
      .post('/api/v1/workers/me/skills')
      .set('Authorization', `Bearer ${worker1Token}`)
      .send({ name: 'House Wiring', yearsUsed: 6 });

    await request(app)
      .post('/api/v1/workers/me/projects')
      .set('Authorization', `Bearer ${worker1Token}`)
      .send({
        title: 'Apartment Wiring',
        category: 'Electrical',
        description: 'Complete 3BHK wiring and MCB panel setup.',
      });

    // Register Worker 2 (Plumber, Pune, 2 yrs, BUSY)
    const w2Res = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Suresh Plumber',
      email: 'suresh.p3@example.com',
      password: 'Password123',
      profession: 'Plumber',
      city: 'Pune',
      area: 'Kothrud',
      experienceYears: 2,
    });
    worker2Code = w2Res.body.workerProfile.workerCode;
    await request(app)
      .put('/api/v1/workers/me')
      .set('Authorization', `Bearer ${w2Res.body.token}`)
      .send({ availabilityStatus: 'BUSY' });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1 & 2. Customer dashboard returns real counts and profile editing persists', async () => {
    const putRes = await request(app)
      .put('/api/v1/customers/me')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ state: 'Telangana', district: 'Hyderabad', preferredLanguage: 'hi' });
    expect(putRes.status).toBe(200);
    expect(putRes.body.customerProfile.state).toBe('Telangana');

    const dashRes = await request(app)
      .get('/api/v1/customers/me/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.stats.totalJobsPosted).toBe(0);
    expect(dashRes.body.recommendedWorkers.length).toBeGreaterThanOrEqual(1);
  });

  it('3–10. Search supports profession, skills, location, experience, availability, combined filters, pagination, and sorting', async () => {
    // 3. Profession
    const byProf = await request(app).get('/api/v1/workers/search?profession=Electrician');
    expect(byProf.status).toBe(200);
    expect(byProf.body.items).toHaveLength(1);
    expect(byProf.body.items[0].workerCode).toBe(worker1Code);

    // 4. Skills
    const bySkill = await request(app).get('/api/v1/workers/search?skills=House+Wiring');
    expect(bySkill.body.items).toHaveLength(1);

    // 5. Location
    const byCity = await request(app).get('/api/v1/workers/search?city=Pune');
    expect(byCity.body.items).toHaveLength(1);
    expect(byCity.body.items[0].workerCode).toBe(worker2Code);

    // 6. Experience
    const byExp = await request(app).get('/api/v1/workers/search?minExperience=5');
    expect(byExp.body.items).toHaveLength(1);
    expect(byExp.body.items[0].workerCode).toBe(worker1Code);

    // 7. Availability
    const byAvail = await request(app).get('/api/v1/workers/search?availability=BUSY');
    expect(byAvail.body.items).toHaveLength(1);
    expect(byAvail.body.items[0].workerCode).toBe(worker2Code);

    // 8. Multiple filters combined
    const combined = await request(app).get(
      '/api/v1/workers/search?profession=Electrician&city=Hyderabad&minExperience=4&availability=AVAILABLE&hasPortfolio=true'
    );
    expect(combined.body.items).toHaveLength(1);

    // 9. Pagination
    const paged = await request(app).get('/api/v1/workers/search?page=1&limit=1');
    expect(paged.body.items).toHaveLength(1);
    expect(paged.body.pagination.total).toBe(2);
    expect(paged.body.pagination.totalPages).toBe(2);

    // 10. Sorting by experience
    const sorted = await request(app).get('/api/v1/workers/search?sort=experience');
    expect(sorted.body.items[0].experienceYears).toBe(6);
  });

  it('11 & 12. Public profile & portfolio respect privacy settings and track customer view', async () => {
    const pubRes = await request(app)
      .get(`/api/v1/workers/${worker1Code}/public`)
      .set('Authorization', `Bearer ${customerToken}`);

    expect(pubRes.status).toBe(200);
    expect(pubRes.body.contact.phone).toBeNull();
    expect(pubRes.body.contact.email).toBeNull();
    expect(pubRes.body.location.area).toBeNull(); // CITY_ONLY

    const portRes = await request(app).get(`/api/v1/workers/${worker1Code}/portfolio`);
    expect(portRes.status).toBe(200);
    expect(portRes.body.items).toHaveLength(1);

    // Dashboard now reflects recently viewed worker
    const dashRes = await request(app)
      .get('/api/v1/customers/me/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(dashRes.body.recentlyViewedWorkers).toHaveLength(1);
    expect(dashRes.body.recentlyViewedWorkers[0].workerCode).toBe(worker1Code);
  });

  it('13, 14 & 15. Shortlisting, duplicate prevention (409), and removal work', async () => {
    const addRes = await request(app)
      .post('/api/v1/customers/me/shortlist')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ workerCode: worker1Code });
    expect(addRes.status).toBe(201);

    const dupRes = await request(app)
      .post('/api/v1/customers/me/shortlist')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ workerCode: worker1Code });
    expect(dupRes.status).toBe(409);

    const listRes = await request(app)
      .get('/api/v1/customers/me/shortlist')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(listRes.body.items).toHaveLength(1);

    const delRes = await request(app)
      .delete(`/api/v1/customers/me/shortlist/${worker1Code}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(delRes.status).toBe(200);
  });

  it('16. Worker comparison returns up to 3 workers side-by-side', async () => {
    const cmpRes = await request(app)
      .post('/api/v1/workers/compare')
      .send({ workerCodes: [worker1Code, worker2Code] });
    expect(cmpRes.status).toBe(200);
    expect(cmpRes.body.items).toHaveLength(2);
  });

  it('17 & 18. Matching score calculation & missing info handling', async () => {
    const matchRes = await request(app)
      .post('/api/v1/matching/workers')
      .send({
        profession: 'Electrician',
        requiredSkills: ['House Wiring'],
        city: 'Hyderabad',
        minExperienceYears: 5,
      });

    expect(matchRes.status).toBe(200);
    expect(matchRes.body.items[0].workerCode).toBe(worker1Code);
    expect(matchRes.body.items[0].match.score).toBeGreaterThan(
      matchRes.body.items[1].match.score
    );
    expect(matchRes.body.items[0].match.reasons.length).toBeGreaterThan(0);

    // Missing requirements should not produce false skill/location matches
    const emptyReqRes = await request(app).post('/api/v1/matching/workers').send({});
    expect(emptyReqRes.status).toBe(200);
    expect(emptyReqRes.body.items[0].match.breakdown.skill).toBe(0);
    expect(emptyReqRes.body.items[0].match.breakdown.location).toBe(0);
  });

  it('19 & 20. Enquiry creation works and unauthorized role access returns 403', async () => {
    const enqRes = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        workerCode: worker1Code,
        subject: 'Rewire 2BHK Flat',
        message: 'Need complete rewiring and MCB check next week.',
        workLocation: 'Gachibowli, Hyderabad',
        contactConsent: true,
      });
    expect(enqRes.status).toBe(201);

    const custEnq = await request(app)
      .get('/api/v1/customers/me/enquiries')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custEnq.status).toBe(200);
    expect(custEnq.body.items).toHaveLength(1);

    const workerEnq = await request(app)
      .get('/api/v1/workers/me/enquiries')
      .set('Authorization', `Bearer ${worker1Token}`);
    expect(workerEnq.status).toBe(200);
    expect(workerEnq.body.items).toHaveLength(1);

    // Unauthorized access checks
    const workerAccessCust = await request(app)
      .get('/api/v1/customers/me/shortlist')
      .set('Authorization', `Bearer ${worker1Token}`);
    expect(workerAccessCust.status).toBe(403);

    const custAccessWorkerEnq = await request(app)
      .get('/api/v1/workers/me/enquiries')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custAccessWorkerEnq.status).toBe(403);
  });
});
