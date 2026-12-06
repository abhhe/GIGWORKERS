import { execSync } from 'child_process';
import path from 'path';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/utils/db';

describe('Phase 4 — Job Posting, Applications, Hiring, Completion, Reviews & Notifications', () => {
  let cust1Token = '';
  let cust2Token = '';
  let worker1Token = '';
  let worker1Code = '';
  let worker2Token = '';
  let jobId = '';
  let closedJobId = '';
  let app1Id = '';
  let app2Id = '';

  beforeAll(async () => {
    execSync('npx prisma db push --force-reset --skip-generate', {
      cwd: path.resolve(__dirname, '..'),
      env: { ...process.env, DATABASE_URL: 'file:./prisma/test.db' },
      stdio: 'pipe',
    });

    const c1 = await request(app).post('/api/v1/auth/register/customer').send({
      fullName: 'Customer One',
      email: 'cust1.p4@example.com',
      password: 'Password123',
      customerType: 'CONTRACTOR',
      city: 'Hyderabad',
    });
    cust1Token = c1.body.token;

    const c2 = await request(app).post('/api/v1/auth/register/customer').send({
      fullName: 'Customer Two',
      email: 'cust2.p4@example.com',
      password: 'Password123',
      customerType: 'INDIVIDUAL',
      city: 'Hyderabad',
    });
    cust2Token = c2.body.token;

    const w1 = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Worker One',
      email: 'worker1.p4@example.com',
      password: 'Password123',
      profession: 'Electrician',
      city: 'Hyderabad',
      experienceYears: 5,
    });
    worker1Token = w1.body.token;
    worker1Code = w1.body.workerProfile.workerCode;

    const w2 = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Worker Two',
      email: 'worker2.p4@example.com',
      password: 'Password123',
      profession: 'Electrician',
      city: 'Hyderabad',
      experienceYears: 3,
    });
    worker2Token = w2.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1, 2 & 3. Customer creates and edits own job; another customer cannot edit (403)', async () => {
    const createRes = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({
        title: 'Need Electrician for 2BHK Rewiring',
        description: 'Complete rewiring and MCB distribution panel installation.',
        tradeCategory: 'Electrician',
        requiredSkills: ['House Wiring'],
        city: 'Hyderabad',
        area: 'Madhapur',
        workType: 'ONE_TIME',
        budgetMin: 3000,
        budgetMax: 5000,
        budgetType: 'FIXED',
        workersRequired: 1,
        status: 'OPEN',
      });

    expect(createRes.status).toBe(201);
    jobId = createRes.body.job.id;

    const editRes = await request(app)
      .put(`/api/v1/jobs/${jobId}`)
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({ budgetMax: 5500 });
    expect(editRes.status).toBe(200);
    expect(editRes.body.job.budgetMax).toBe(5500);

    const unauthEdit = await request(app)
      .put(`/api/v1/jobs/${jobId}`)
      .set('Authorization', `Bearer ${cust2Token}`)
      .send({ title: 'Hijacked' });
    expect(unauthEdit.status).toBe(403);
  });

  it('4, 5, 6, 7 & 9. Worker discovers jobs, applies once; duplicates, customer apply, and closed jobs rejected', async () => {
    const discRes = await request(app)
      .get('/api/v1/jobs?profession=Electrician&city=Hyderabad')
      .set('Authorization', `Bearer ${worker1Token}`);
    expect(discRes.status).toBe(200);
    expect(discRes.body.items).toHaveLength(1);
    expect(discRes.body.items[0].id).toBe(jobId);

    // 5. Worker 1 applies
    const appRes = await request(app)
      .post(`/api/v1/jobs/${jobId}/applications`)
      .set('Authorization', `Bearer ${worker1Token}`)
      .send({
        coverNote: 'I have 5 years of residential wiring experience.',
        relevantExperienceYears: 5,
        proposedRate: 4500,
      });
    expect(appRes.status).toBe(201);
    app1Id = appRes.body.application.id;

    // 6. Duplicate application prevented
    const dupApp = await request(app)
      .post(`/api/v1/jobs/${jobId}/applications`)
      .set('Authorization', `Bearer ${worker1Token}`)
      .send({ coverNote: 'Applying again for same job.' });
    expect(dupApp.status).toBe(409);

    // 7. Customer cannot apply as worker
    const custApply = await request(app)
      .post(`/api/v1/jobs/${jobId}/applications`)
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({ coverNote: 'Customer trying to apply.' });
    expect(custApply.status).toBe(403);

    // 9. Closed job rejects applications
    const closedCreate = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({
        title: 'Closed Job Test',
        description: 'This job will be closed immediately for testing.',
        tradeCategory: 'Electrician',
        city: 'Hyderabad',
        status: 'OPEN',
      });
    closedJobId = closedCreate.body.job.id;

    await request(app)
      .patch(`/api/v1/jobs/${closedJobId}/status`)
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({ status: 'CLOSED' });

    const closedApply = await request(app)
      .post(`/api/v1/jobs/${closedJobId}/applications`)
      .set('Authorization', `Bearer ${worker2Token}`)
      .send({ coverNote: 'Applying to closed job.' });
    expect(closedApply.status).toBe(400);

    // Worker 2 applies to open jobId for comparison/concurrency tests
    const app2Res = await request(app)
      .post(`/api/v1/jobs/${jobId}/applications`)
      .set('Authorization', `Bearer ${worker2Token}`)
      .send({ coverNote: 'Worker 2 applying to open job.' });
    expect(app2Res.status).toBe(201);
    app2Id = app2Res.body.application.id;
  });

  it('10, 11, 12, 13, 14 & 15. Customer views, shortlists, rejects, accepts; unauthorized & concurrent assignments blocked', async () => {
    const listRes = await request(app)
      .get(`/api/v1/jobs/${jobId}/applications`)
      .set('Authorization', `Bearer ${cust1Token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.items).toHaveLength(2);

    // 11. Shortlist Worker 1
    const shortlistRes = await request(app)
      .patch(`/api/v1/applications/${app1Id}/status`)
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({ status: 'SHORTLISTED' });
    expect(shortlistRes.status).toBe(200);
    expect(shortlistRes.body.application.status).toBe('SHORTLISTED');

    // 14. Unauthorized status change by Customer 2 rejected
    const unauthStatus = await request(app)
      .patch(`/api/v1/applications/${app1Id}/status`)
      .set('Authorization', `Bearer ${cust2Token}`)
      .send({ status: 'REJECTED' });
    expect(unauthStatus.status).toBe(403);

    // 13 & 15. Concurrent accept attempts on a 1-worker job: only one can succeed!
    const [accept1, accept2] = await Promise.all([
      request(app)
        .post(`/api/v1/applications/${app1Id}/accept`)
        .set('Authorization', `Bearer ${cust1Token}`),
      request(app)
        .post(`/api/v1/applications/${app2Id}/accept`)
        .set('Authorization', `Bearer ${cust1Token}`),
    ]);

    const statuses = [accept1.status, accept2.status].sort();
    expect(statuses).toEqual([200, 409]);

    // Ensure app1 is accepted (if app2 won race, reject the other; in SQLite sequential tx app1 usually wins)
    const winnerAppId = accept1.status === 200 ? app1Id : app2Id;
    const loserAppId = accept1.status === 200 ? app2Id : app1Id;

    // 12. Reject loser
    const rejectRes = await request(app)
      .patch(`/api/v1/applications/${loserAppId}/status`)
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({ status: 'REJECTED' });
    expect(rejectRes.status).toBe(200);

    // Accepted application cannot be overwritten
    const overwriteAccepted = await request(app)
      .patch(`/api/v1/applications/${winnerAppId}/status`)
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({ status: 'REJECTED' });
    expect(overwriteAccepted.status).toBe(409);
  });

  it('16, 17, 18, 20 & 21. Work start, completion request/confirm, review eligibility & duplicate prevention', async () => {
    // Review before completion is rejected
    const earlyReview = await request(app)
      .post(`/api/v1/jobs/${jobId}/reviews`)
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({ rating: 5, comment: 'Too early!' });
    expect(earlyReview.status).toBe(400);

    // 16. Start work
    const startRes = await request(app)
      .post(`/api/v1/jobs/${jobId}/start`)
      .set('Authorization', `Bearer ${cust1Token}`);
    expect(startRes.status).toBe(200);
    expect(startRes.body.job.workStatus).toBe('IN_PROGRESS');

    // 17. Completion request by Customer
    const reqComp = await request(app)
      .post(`/api/v1/jobs/${jobId}/completion-request`)
      .set('Authorization', `Bearer ${cust1Token}`);
    expect(reqComp.status).toBe(200);
    expect(reqComp.body.job.workStatus).toBe('COMPLETION_REQUESTED');

    // Same party cannot confirm their own completion request
    const selfConfirm = await request(app)
      .post(`/api/v1/jobs/${jobId}/completion-confirm`)
      .set('Authorization', `Bearer ${cust1Token}`);
    expect(selfConfirm.status).toBe(400);

    // 18. Other party (assigned worker) confirms completion
    const assignedToken = await (async () => {
      const a = await prisma.jobAssignment.findFirst({
        where: { jobId },
        include: { workerProfile: true },
      });
      return a?.workerProfile.workerCode === worker1Code ? worker1Token : worker2Token;
    })();

    const confirmRes = await request(app)
      .post(`/api/v1/jobs/${jobId}/completion-confirm`)
      .set('Authorization', `Bearer ${assignedToken}`);
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.job.workStatus).toBe('COMPLETED');

    // 20. Eligible customer submits review
    const revRes = await request(app)
      .post(`/api/v1/jobs/${jobId}/reviews`)
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({ rating: 5, comment: 'Clean wiring and punctual completion.' });
    expect(revRes.status).toBe(201);

    // 21. Duplicate review prevented
    const dupRev = await request(app)
      .post(`/api/v1/jobs/${jobId}/reviews`)
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({ rating: 4, comment: 'Duplicate review.' });
    expect(dupRev.status).toBe(409);
  });

  it('19, 22, 23 & 24. Dispute creation, notifications, read status, and DB persistence', async () => {
    // 19. Dispute creation on another job
    const dJob = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({
        title: 'Dispute Test Job',
        description: 'Job created to test dispute recording.',
        tradeCategory: 'Electrician',
        city: 'Hyderabad',
      });
    const dJobId = dJob.body.job.id;
    const dApp = await request(app)
      .post(`/api/v1/jobs/${dJobId}/applications`)
      .set('Authorization', `Bearer ${worker1Token}`)
      .send({ coverNote: 'Applying for dispute test job.' });
    await request(app)
      .post(`/api/v1/applications/${dApp.body.application.id}/accept`)
      .set('Authorization', `Bearer ${cust1Token}`);

    const disputeRes = await request(app)
      .post(`/api/v1/jobs/${dJobId}/dispute`)
      .set('Authorization', `Bearer ${cust1Token}`)
      .send({ reason: 'Delay in starting scheduled work.' });
    expect(disputeRes.status).toBe(200);
    expect(disputeRes.body.job.workStatus).toBe('DISPUTED');

    // 22 & 23. Notifications created and marked as read
    const notifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${worker1Token}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.items.length).toBeGreaterThan(0);
    expect(notifRes.body.unreadCount).toBeGreaterThan(0);

    const firstNotifId = notifRes.body.items[0].id;
    const markRes = await request(app)
      .patch(`/api/v1/notifications/${firstNotifId}/read`)
      .set('Authorization', `Bearer ${worker1Token}`);
    expect(markRes.status).toBe(200);
    expect(markRes.body.notification.isRead).toBe(true);

    // 24. Persistence across fresh Prisma client
    await prisma.$disconnect();
    const fresh = new PrismaClient({
      datasources: { db: { url: 'file:./prisma/test.db' } },
    });
    const persisted = await fresh.job.findUnique({
      where: { id: jobId },
      include: { reviews: true, completions: true },
    });
    expect(persisted?.workStatus).toBe('COMPLETED');
    expect(persisted?.reviews).toHaveLength(1);
    expect(persisted?.completions).toHaveLength(1);
    await fresh.$disconnect();
  });
});
