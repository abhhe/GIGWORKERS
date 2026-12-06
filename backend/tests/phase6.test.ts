import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/utils/db';
import { PRIVATE_DOCS_DIR } from '../src/utils/uploadSecurity';

const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

describe('Phase 6 — Admin Dashboard, Verification, Complaints, Moderation & Audit Logs', () => {
  let adminToken = '';
  let workerToken = '';
  let workerUserId = '';
  let customerToken = '';
  let verificationId = '';
  let complaintId = '';
  let jobId = '';

  beforeAll(async () => {
    execSync('npx prisma db push --force-reset --skip-generate', {
      cwd: path.resolve(__dirname, '..'),
      env: { ...process.env, DATABASE_URL: 'file:./prisma/test.db' },
      stdio: 'pipe',
    });

    const adminHash = await bcrypt.hash('AdminPhase6!123', 10);
    await prisma.user.create({
      data: {
        fullName: 'Phase 6 Admin',
        email: 'admin.p6@kaamsetu.local',
        passwordHash: adminHash,
        role: 'ADMIN',
        isActive: true,
      },
    });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: 'admin.p6@kaamsetu.local',
      password: 'AdminPhase6!123',
    });
    adminToken = adminLogin.body.token;

    const wRes = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Arjun Worker',
      email: 'arjun.p6@example.com',
      password: 'Password123',
      profession: 'Electrician',
      city: 'Hyderabad',
    });
    workerToken = wRes.body.token;
    workerUserId = wRes.body.user.id;

    const cRes = await request(app).post('/api/v1/auth/register/customer').send({
      fullName: 'Kavita Customer',
      email: 'kavita.p6@example.com',
      password: 'Password123',
      customerType: 'INDIVIDUAL',
      city: 'Hyderabad',
    });
    customerToken = cRes.body.token;

    const jobRes = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        title: 'Test Moderation Job',
        description: 'Job created for Phase 6 moderation testing.',
        tradeCategory: 'Electrician',
        city: 'Hyderabad',
      });
    jobId = jobRes.body.job.id;
  });

  afterAll(async () => {
    const vr = verificationId
      ? await prisma.verificationRequest.findUnique({ where: { id: verificationId } })
      : null;
    if (vr?.documentUrl) {
      const p = path.join(PRIVATE_DOCS_DIR, path.basename(vr.documentUrl));
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
    await prisma.$disconnect();
  });

  it('1. Non-admin access to admin APIs is denied (401/403)', async () => {
    const unauth = await request(app).get('/api/v1/admin/stats');
    expect(unauth.status).toBe(401);

    const workerRes = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(workerRes.status).toBe(403);

    const custRes = await request(app)
      .get('/api/v1/admin/verifications')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custRes.status).toBe(403);
  });

  it('2, 3 & 4. Worker submits verification (never auto-verified), private doc restricted to ADMIN, valid transitions & history preserved', async () => {
    const subRes = await request(app)
      .post('/api/v1/workers/me/verifications')
      .set('Authorization', `Bearer ${workerToken}`)
      .field('documentType', 'Aadhaar Masked')
      .field('notes', 'Masked last 4 digits visible')
      .attach('document', VALID_PNG_BUFFER, { filename: 'id.png', contentType: 'image/png' });

    expect(subRes.status).toBe(201);
    expect(subRes.body.verificationRequest.status).toBe('PENDING');
    verificationId = subRes.body.verificationRequest.id;

    // Customer cannot access private document or decide verification
    const custDoc = await request(app)
      .get(`/api/v1/admin/verifications/${verificationId}/document`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custDoc.status).toBe(403);

    const unauthDecide = await request(app)
      .patch(`/api/v1/admin/verifications/${verificationId}`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ status: 'APPROVED', reviewNotes: 'Self approve' });
    expect(unauthDecide.status).toBe(403);

    // Admin can inspect private document
    const adminDoc = await request(app)
      .get(`/api/v1/admin/verifications/${verificationId}/document`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDoc.status).toBe(200);

    // Admin transitions PENDING -> UNDER_REVIEW -> APPROVED
    const underRev = await request(app)
      .patch(`/api/v1/admin/verifications/${verificationId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'UNDER_REVIEW', reviewNotes: 'Checking submitted ID' });
    expect(underRev.status).toBe(200);

    const approve = await request(app)
      .patch(`/api/v1/admin/verifications/${verificationId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'APPROVED',
        reviewNotes: 'Identity document matches profile name',
        checkedItems: 'Name & Photo ID',
      });
    expect(approve.status).toBe(200);

    // Invalid transition APPROVED -> REJECTED rejected
    const invalidTrans = await request(app)
      .patch(`/api/v1/admin/verifications/${verificationId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'REJECTED', reviewNotes: 'Late reject' });
    expect(invalidTrans.status).toBe(400);

    // Worker history preserved
    const workerHist = await request(app)
      .get('/api/v1/workers/me/verifications')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(workerHist.status).toBe(200);
    expect(workerHist.body.verificationStatus).toBe('VERIFIED');
    expect(workerHist.body.items[0].history).toHaveLength(3);
  });

  it('5. Complaint submission, admin internal notes hidden from ordinary users, and status transitions', async () => {
    const cCreate = await request(app)
      .post('/api/v1/complaints')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        category: 'BEHAVIOUR',
        reason: 'Late arrival at site',
        description: 'Worker arrived 3 hours late without prior notice.',
        jobId,
      });
    expect(cCreate.status).toBe(201);
    complaintId = cCreate.body.complaint.id;

    const adminUpdate = await request(app)
      .patch(`/api/v1/admin/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'RESOLVED',
        internalNotes: 'CONFIDENTIAL: First warning issued internally.',
        resolutionNotes: 'Spoke with both parties and resolved.',
      });
    expect(adminUpdate.status).toBe(200);

    // Ordinary user sees resolutionNotes but NEVER internalNotes or internal history
    const userComplaints = await request(app)
      .get('/api/v1/complaints/me')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(userComplaints.status).toBe(200);
    expect(userComplaints.body.items[0].internalNotes).toBeUndefined();
    expect(JSON.stringify(userComplaints.body.items[0])).not.toContain('CONFIDENTIAL');
  });

  it('6. Unauthorized moderation denied; admin moderation & account restriction logged in AuditLog', async () => {
    const unauthMod = await request(app)
      .patch(`/api/v1/admin/jobs/${jobId}/moderate`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ status: 'MODERATED_HIDDEN', reason: 'Unauthorized' });
    expect(unauthMod.status).toBe(403);

    const modJob = await request(app)
      .patch(`/api/v1/admin/jobs/${jobId}/moderate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'MODERATED_HIDDEN', reason: 'Duplicate spam posting' });
    expect(modJob.status).toBe(200);

    // Restrict worker account
    const restrictRes = await request(app)
      .patch(`/api/v1/admin/users/${workerUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false, reason: 'Policy violation review' });
    expect(restrictRes.status).toBe(200);

    // Restricted user cannot login
    const restrictedLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: 'arjun.p6@example.com',
      password: 'Password123',
    });
    expect(restrictedLogin.status).toBe(403);

    // Audit logs pagination & filtering
    const auditRes = await request(app)
      .get('/api/v1/admin/audit-logs?action=RESTRICT_USER&page=1&limit=5')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.items.length).toBeGreaterThanOrEqual(1);
    expect(auditRes.body.items[0].action).toBe('RESTRICT_USER');
  });
});
