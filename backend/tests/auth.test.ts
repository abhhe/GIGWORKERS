import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/utils/db';

const testDbPath = path.resolve(__dirname, '../prisma/test.db');

describe('Phase 1 — Backend Foundation, Database & Authentication', () => {
  let workerToken = '';
  let customerToken = '';
  let adminToken = '';

  beforeAll(async () => {
    execSync('npx prisma db push --force-reset --skip-generate', {
      cwd: path.resolve(__dirname, '..'),
      env: {
        ...process.env,
        DATABASE_URL: 'file:./prisma/test.db',
      },
      stdio: 'pipe',
    });

    // Seed an admin account directly in test DB (not via public registration)
    const adminHash = await bcrypt.hash('AdminTest123!', 10);
    await prisma.user.create({
      data: {
        fullName: 'Test Admin',
        email: 'admin@test.kaamsetu.local',
        passwordHash: adminHash,
        role: 'ADMIN',
        isActive: true,
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
    if (fs.existsSync(testDbPath)) {
      try {
        fs.unlinkSync(testDbPath);
      } catch {
        // Ignore Windows file lock cleanup if still releasing
      }
    }
  });

  it('GET /health and /api/v1/health return ok with connected database', async () => {
    const resRoot = await request(app).get('/health');
    expect(resRoot.status).toBe(200);
    expect(resRoot.body.status).toBe('ok');
    expect(resRoot.body.database).toBe('connected');

    const resV1 = await request(app).get('/api/v1/health');
    expect(resV1.status).toBe(200);
    expect(resV1.body.status).toBe('ok');
  });

  it('1. Successful worker registration creates WORKER, unique Worker ID, and omits passwordHash', async () => {
    const res = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Suresh Yadav',
      email: 'suresh@example.com',
      phone: '9876543210',
      password: 'Password123',
      profession: 'Plumber',
      city: 'Pune',
      area: 'Kothrud',
      experienceYears: 5,
      preferredLanguage: 'hi',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('WORKER');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.workerProfile.workerCode).toMatch(/^KS-W-[A-Z0-9]{6}$/);
    expect(res.body.workerProfile.profession).toBe('Plumber');
    expect(res.body.token).toBeTruthy();

    workerToken = res.body.token;
  });

  it('2. Successful customer registration creates CUSTOMER with customerType', async () => {
    const res = await request(app).post('/api/v1/auth/register/customer').send({
      fullName: 'Priya Builders',
      email: 'priya@example.com',
      phone: '9876543211',
      password: 'Password123',
      customerType: 'CONTRACTOR',
      city: 'Pune',
      area: 'Baner',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('CUSTOMER');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.customerProfile.customerType).toBe('CONTRACTOR');
    expect(res.body.token).toBeTruthy();

    customerToken = res.body.token;
  });

  it('3. Duplicate account registration returns 409 Conflict', async () => {
    const res = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Duplicate User',
      email: 'suresh@example.com',
      password: 'Password123',
      profession: 'Electrician',
      city: 'Pune',
    });

    expect(res.status).toBe(409);
  });

  it('4. Successful login works with email or phone', async () => {
    const resEmail = await request(app).post('/api/v1/auth/login').send({
      identifier: 'suresh@example.com',
      password: 'Password123',
    });
    expect(resEmail.status).toBe(200);
    expect(resEmail.body.token).toBeTruthy();
    expect(resEmail.body.user.passwordHash).toBeUndefined();

    const resPhone = await request(app).post('/api/v1/auth/login').send({
      identifier: '9876543210',
      password: 'Password123',
    });
    expect(resPhone.status).toBe(200);
    workerToken = resPhone.body.token;
  });

  it('5. Incorrect password returns 401 Unauthorized', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      identifier: 'suresh@example.com',
      password: 'WrongPassword123',
    });

    expect(res.status).toBe(401);
  });

  it('6. Invalid authentication token returns 401 Unauthorized', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');

    expect(res.status).toBe(401);
  });

  it('7. Accessing protected endpoints without authentication returns 401 Unauthorized', async () => {
    const resMe = await request(app).get('/api/v1/auth/me');
    expect(resMe.status).toBe(401);

    const resWorker = await request(app).get('/api/v1/workers/me');
    expect(resWorker.status).toBe(401);
  });

  it('8. Worker accessing customer-only endpoints returns 403 Forbidden', async () => {
    const resGet = await request(app)
      .get('/api/v1/customers/me')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(resGet.status).toBe(403);

    const resPut = await request(app)
      .put('/api/v1/customers/me')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ city: 'Mumbai' });
    expect(resPut.status).toBe(403);
  });

  it('9. Customer accessing admin-only endpoints returns 403 Forbidden', async () => {
    const resStats = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(resStats.status).toBe(403);

    const resLogs = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(resLogs.status).toBe(403);
  });

  it('10. Unauthorized admin registration is blocked', async () => {
    const resNoRoute = await request(app).post('/api/v1/auth/register/admin').send({
      fullName: 'Fake Admin',
      email: 'fakeadmin@example.com',
      password: 'Password123',
    });
    expect(resNoRoute.status).toBe(404);

    const resRoleOverride = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Escalator',
      email: 'escalate@example.com',
      password: 'Password123',
      profession: 'Carpenter',
      city: 'Delhi',
      role: 'ADMIN',
    });
    expect(resRoleOverride.status).toBe(403);
  });

  it('11. Successful retrieval of current user and logout invalidates session', async () => {
    const resMe = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(resMe.status).toBe(200);
    expect(resMe.body.user.email).toBe('suresh@example.com');
    expect(resMe.body.workerProfile.profession).toBe('Plumber');

    // Admin login & access works
    const resAdminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: 'admin@test.kaamsetu.local',
      password: 'AdminTest123!',
    });
    expect(resAdminLogin.status).toBe(200);
    adminToken = resAdminLogin.body.token;

    const resAdminStats = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(resAdminStats.status).toBe(200);
    expect(resAdminStats.body.totalWorkers).toBe(1);

    // Logout revokes token
    const resLogout = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(resLogout.status).toBe(200);

    const resAfterLogout = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(resAfterLogout.status).toBe(401);
  });

  it('12. Database persistence survives client disconnect and fresh reconnection', async () => {
    await prisma.$disconnect();

    const freshClient = new PrismaClient({
      datasources: { db: { url: 'file:./prisma/test.db' } },
    });

    const persistedWorker = await freshClient.user.findUnique({
      where: { email: 'suresh@example.com' },
      include: { workerProfile: true },
    });

    expect(persistedWorker).not.toBeNull();
    expect(persistedWorker?.workerProfile?.profession).toBe('Plumber');
    expect(persistedWorker?.workerProfile?.city).toBe('Pune');

    await freshClient.$disconnect();
  });
});
