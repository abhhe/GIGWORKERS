import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/utils/db';

const testDbPath = path.resolve(__dirname, '../prisma/test.db');

// Minimal valid 1x1 PNG buffer (with PNG magic bytes)
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

describe('Phase 2 — Worker Profile, Skills, Portfolio, Media & QR Identity', () => {
  let workerAToken = '';
  let workerACode = '';
  let workerBToken = '';
  let projectId = '';
  let mediaId = '';
  let uploadedImageUrl = '';
  let skillId = '';

  beforeAll(async () => {
    execSync('npx prisma db push --force-reset --skip-generate', {
      cwd: path.resolve(__dirname, '..'),
      env: { ...process.env, DATABASE_URL: 'file:./prisma/test.db' },
      stdio: 'pipe',
    });

    await prisma.skill.create({
      data: { name: 'House Wiring', category: 'Electrician' },
    });
  });

  afterAll(async () => {
    if (uploadedImageUrl && uploadedImageUrl.startsWith('/uploads/')) {
      const diskPath = path.resolve(__dirname, '..', 'uploads', path.basename(uploadedImageUrl));
      if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath);
    }
    await prisma.$disconnect();
    if (fs.existsSync(testDbPath)) {
      try {
        fs.unlinkSync(testDbPath);
      } catch {
        // ignore
      }
    }
  });

  it('1. Worker profile creation sets initial completion < 100%', async () => {
    const resA = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Vikram Singh',
      email: 'vikram@example.com',
      phone: '9111111111',
      password: 'Password123',
      profession: 'Electrician',
      city: 'Jaipur',
      area: 'Malviya Nagar',
      experienceYears: 4,
      preferredLanguage: 'hi',
    });
    expect(resA.status).toBe(201);
    workerAToken = resA.body.token;
    workerACode = resA.body.workerProfile.workerCode;

    const resMe = await request(app)
      .get('/api/v1/workers/me')
      .set('Authorization', `Bearer ${workerAToken}`);
    expect(resMe.status).toBe(200);
    expect(resMe.body.profileCompletion.percentage).toBeGreaterThan(0);
    expect(resMe.body.profileCompletion.percentage).toBeLessThan(100);

    // Register Worker B for ownership tests
    const resB = await request(app).post('/api/v1/auth/register/worker').send({
      fullName: 'Manoj Verma',
      email: 'manoj@example.com',
      password: 'Password123',
      profession: 'Plumber',
      city: 'Jaipur',
    });
    expect(resB.status).toBe(201);
    workerBToken = resB.body.token;
  });

  it('2 & 3. Worker profile editing preserves partial fields and persists', async () => {
    const resPut = await request(app)
      .put('/api/v1/workers/me')
      .set('Authorization', `Bearer ${workerAToken}`)
      .send({
        bio: 'Experienced residential and commercial electrician in Jaipur.',
        state: 'Rajasthan',
        district: 'Jaipur',
        specializations: ['MCB Panels', 'Inverter Wiring'],
      });

    expect(resPut.status).toBe(200);
    expect(resPut.body.workerProfile.city).toBe('Jaipur'); // preserved
    expect(resPut.body.workerProfile.state).toBe('Rajasthan');
    expect(resPut.body.workerProfile.specializations).toEqual(['MCB Panels', 'Inverter Wiring']);

    const freshClient = new PrismaClient({
      datasources: { db: { url: 'file:./prisma/test.db' } },
    });
    const saved = await freshClient.workerProfile.findUnique({ where: { workerCode: workerACode } });
    expect(saved?.state).toBe('Rajasthan');
    await freshClient.$disconnect();
  });

  it('4 & 5. Skill creation works and duplicate skill is prevented (409)', async () => {
    const resAdd = await request(app)
      .post('/api/v1/workers/me/skills')
      .set('Authorization', `Bearer ${workerAToken}`)
      .send({ name: 'House Wiring', yearsUsed: 4 });

    expect(resAdd.status).toBe(201);
    skillId = resAdd.body.skill.id;

    const resDup = await request(app)
      .post('/api/v1/workers/me/skills')
      .set('Authorization', `Bearer ${workerAToken}`)
      .send({ skillId, yearsUsed: 4 });

    expect(resDup.status).toBe(409);
  });

  it('6, 7 & 9. Portfolio project creation, editing, and unauthorized access blocked (403)', async () => {
    const resCreate = await request(app)
      .post('/api/v1/workers/me/projects')
      .set('Authorization', `Bearer ${workerAToken}`)
      .send({
        title: '3BHK House Rewiring',
        category: 'Electrical',
        description: 'Complete rewiring and new MCB distribution box installation.',
        skillsDemonstrated: ['House Wiring'],
        location: 'Malviya Nagar, Jaipur',
        completionDate: 'Nov 2026',
        duration: '4 days',
      });

    expect(resCreate.status).toBe(201);
    projectId = resCreate.body.project.id;

    const resEdit = await request(app)
      .put(`/api/v1/workers/me/projects/${projectId}`)
      .set('Authorization', `Bearer ${workerAToken}`)
      .send({ duration: '5 days' });
    expect(resEdit.status).toBe(200);
    expect(resEdit.body.project.duration).toBe('5 days');

    // Worker B cannot view or edit Worker A's project
    const resUnauthView = await request(app)
      .get(`/api/v1/workers/me/projects/${projectId}`)
      .set('Authorization', `Bearer ${workerBToken}`);
    expect(resUnauthView.status).toBe(403);

    const resUnauthEdit = await request(app)
      .put(`/api/v1/workers/me/projects/${projectId}`)
      .set('Authorization', `Bearer ${workerBToken}`)
      .send({ title: 'Hacked' });
    expect(resUnauthEdit.status).toBe(403);
  });

  it('10 & 11. Image upload rejects spoofed executable/text files, accepts valid PNG, and blocks unauthorized deletion', async () => {
    // Spoofed .jpg containing executable/script text
    const resFake = await request(app)
      .post(`/api/v1/workers/me/projects/${projectId}/media`)
      .set('Authorization', `Bearer ${workerAToken}`)
      .field('stage', 'AFTER')
      .attach('images', Buffer.from('#!/bin/sh\necho pwned'), {
        filename: 'evil.jpg',
        contentType: 'image/jpeg',
      });

    expect(resFake.status).toBe(400);

    // Valid PNG upload
    const resValid = await request(app)
      .post(`/api/v1/workers/me/projects/${projectId}/media`)
      .set('Authorization', `Bearer ${workerAToken}`)
      .field('stage', 'AFTER')
      .field('caption', 'Completed panel')
      .attach('images', VALID_PNG_BUFFER, {
        filename: 'panel.png',
        contentType: 'image/png',
      });

    expect(resValid.status).toBe(201);
    expect(resValid.body.media).toHaveLength(1);
    mediaId = resValid.body.media[0].id;
    uploadedImageUrl = resValid.body.media[0].imageUrl;

    // Worker B cannot delete Worker A's media
    const resUnauthDelete = await request(app)
      .delete(`/api/v1/workers/me/projects/${projectId}/media/${mediaId}`)
      .set('Authorization', `Bearer ${workerBToken}`);
    expect(resUnauthDelete.status).toBe(403);
  });

  it('12, 13 & 14. Public profile respects privacy settings, increments views, and completion updates', async () => {
    // Update privacy to hide phone/email and show CITY_ONLY
    await request(app)
      .put('/api/v1/workers/me')
      .set('Authorization', `Bearer ${workerAToken}`)
      .send({
        showPhonePublicly: false,
        showEmailPublicly: false,
        publicLocationLevel: 'CITY_ONLY',
        isProfilePublic: true,
      });

    const resPublic = await request(app).get(`/api/v1/workers/${workerACode}/public`);
    expect(resPublic.status).toBe(200);
    expect(resPublic.body.contact.phone).toBeNull();
    expect(resPublic.body.contact.email).toBeNull();
    expect(resPublic.body.location.city).toBe('Jaipur');
    expect(resPublic.body.location.area).toBeNull();
    expect(resPublic.body.passwordHash).toBeUndefined();

    // Dashboard reflects 1 view and higher completion %
    const resDash = await request(app)
      .get('/api/v1/workers/me/dashboard')
      .set('Authorization', `Bearer ${workerAToken}`);
    expect(resDash.status).toBe(200);
    expect(resDash.body.stats.profileViews).toBe(1);
    expect(resDash.body.profileCompletion.percentage).toBeGreaterThanOrEqual(80);

    // Private profile blocks public access
    await request(app)
      .put('/api/v1/workers/me')
      .set('Authorization', `Bearer ${workerAToken}`)
      .send({ isProfilePublic: false });

    const resPrivate = await request(app).get(`/api/v1/workers/${workerACode}/public`);
    expect(resPrivate.status).toBe(403);
  });

  it('15 & 16. QR code generation points to /w/:workerCode and resolves when public', async () => {
    await request(app)
      .put('/api/v1/workers/me')
      .set('Authorization', `Bearer ${workerAToken}`)
      .send({ isProfilePublic: true });

    const resQr = await request(app)
      .get('/api/v1/workers/me/qr')
      .set('Authorization', `Bearer ${workerAToken}`);

    expect(resQr.status).toBe(200);
    expect(resQr.body.workerCode).toBe(workerACode);
    expect(resQr.body.publicUrl).toContain(`/w/${workerACode}`);
    expect(resQr.body.qrDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(resQr.body.qrSvg).toContain('<svg');
  });

  it('8. Portfolio project deletion cleans up project and media', async () => {
    const resDel = await request(app)
      .delete(`/api/v1/workers/me/projects/${projectId}`)
      .set('Authorization', `Bearer ${workerAToken}`);

    expect(resDel.status).toBe(200);

    const resGet = await request(app)
      .get(`/api/v1/workers/me/projects/${projectId}`)
      .set('Authorization', `Bearer ${workerAToken}`);
    expect(resGet.status).toBe(404);
  });
});
