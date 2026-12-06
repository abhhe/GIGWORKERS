import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { evaluateWorkerMatch } from '../services/matching.service';
import { prisma } from '../utils/db';
import { parseJsonArray } from '../utils/sanitize';

const router = Router();

const applySchema = z.object({
  coverNote: z.string().trim().min(5, 'Please write a short application message').max(1500),
  relevantExperienceYears: z.coerce.number().int().min(0).max(60).default(0),
  relevantSkills: z.array(z.string().trim().min(1)).max(15).default([]),
  expectedAvailability: z.string().trim().max(80).default('IMMEDIATE'),
  proposedRate: z.coerce.number().int().min(0).nullable().optional(),
});

const statusUpdateSchema = z.object({
  status: z.enum(['SHORTLISTED', 'CONTACTED', 'REJECTED']),
  note: z.string().trim().max(300).default(''),
});

const VALID_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['SHORTLISTED', 'REJECTED'],
  SHORTLISTED: ['CONTACTED', 'REJECTED'],
  CONTACTED: ['REJECTED'],
};

router.post(
  '/jobs/:jobId/applications',
  requireAuth,
  requireRole('WORKER'),
  validateBody(applySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const jobId = String(req.params.jobId);
      const job = await prisma.job.findUnique({
        where: { id: jobId },
        include: { requiredSkills: { include: { skill: true } } },
      });

      if (!job || job.status === 'MODERATED_HIDDEN') {
        return res.status(404).json({ error: 'Job not found' });
      }
      if (job.customerId === req.user!.id) {
        return res.status(403).json({ error: 'You cannot apply to your own job' });
      }
      if (job.status !== 'OPEN') {
        return res.status(400).json({ error: `Cannot apply to a job with status ${job.status}` });
      }

      const worker = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        include: {
          skills: { include: { skill: true } },
          reviews: { select: { rating: true } },
        },
      });
      if (!worker) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      const existing = await prisma.jobApplication.findUnique({
        where: {
          jobId_workerProfileId: {
            jobId: job.id,
            workerProfileId: worker.id,
          },
        },
      });
      if (existing && existing.status !== 'WITHDRAWN') {
        return res.status(409).json({ error: 'You have already applied to this job' });
      }

      const data = req.body as z.infer<typeof applySchema>;
      const rc = worker.reviews.length;
      const match = evaluateWorkerMatch(
        {
          profession: worker.profession,
          skills: worker.skills.map((s) => s.skill.name),
          specializations: parseJsonArray(worker.specializations),
          city: worker.city,
          area: worker.area,
          state: worker.state,
          experienceYears: worker.experienceYears,
          availabilityStatus: worker.availabilityStatus,
          verificationStatus: worker.verificationStatus,
          averageRating: rc > 0 ? worker.reviews.reduce((a, b) => a + b.rating, 0) / rc : null,
          reviewCount: rc,
        },
        {
          profession: job.tradeCategory,
          requiredSkills: job.requiredSkills.map((rs) => rs.skill.name),
          city: job.city,
          area: job.area,
          state: job.state,
          minExperienceYears: job.minExperienceYears,
        }
      );

      const application = await prisma.$transaction(async (tx) => {
        const appRecord = existing
          ? await tx.jobApplication.update({
              where: { id: existing.id },
              data: {
                coverNote: data.coverNote,
                relevantExperienceYears: data.relevantExperienceYears,
                relevantSkills: JSON.stringify(data.relevantSkills),
                expectedAvailability: data.expectedAvailability,
                proposedRate: data.proposedRate ?? null,
                matchScore: match.score,
                matchExplanation: JSON.stringify(match.reasons),
                status: 'PENDING',
              },
            })
          : await tx.jobApplication.create({
              data: {
                jobId: job.id,
                workerProfileId: worker.id,
                coverNote: data.coverNote,
                relevantExperienceYears: data.relevantExperienceYears,
                relevantSkills: JSON.stringify(data.relevantSkills),
                expectedAvailability: data.expectedAvailability,
                proposedRate: data.proposedRate ?? null,
                matchScore: match.score,
                matchExplanation: JSON.stringify(match.reasons),
                status: 'PENDING',
              },
            });

        await tx.applicationStatusHistory.create({
          data: {
            applicationId: appRecord.id,
            fromStatus: existing ? existing.status : 'NONE',
            toStatus: 'PENDING',
            changedById: req.user!.id,
            note: 'Application submitted',
          },
        });

        await tx.notification.create({
          data: {
            userId: job.customerId,
            title: 'New Job Application',
            message: `${req.user!.fullName} applied for "${job.title}".`,
            type: 'JOB_UPDATE',
            linkUrl: `/customer/jobs/${job.id}/applications`,
          },
        });

        return appRecord;
      });

      return res.status(201).json({ application });
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  '/jobs/:jobId/applications',
  requireAuth,
  requireRole('CUSTOMER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const jobId = String(req.params.jobId);
      const job = await prisma.job.findUnique({ where: { id: jobId } });
      if (!job) return res.status(404).json({ error: 'Job not found' });
      if (job.customerId !== req.user!.id) {
        return res.status(403).json({ error: 'Forbidden: you do not own this job' });
      }

      const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';

      const applications = await prisma.jobApplication.findMany({
        where: {
          jobId,
          ...(statusFilter ? { status: statusFilter } : {}),
        },
        orderBy: [{ matchScore: 'desc' }, { createdAt: 'desc' }],
        include: {
          workerProfile: {
            include: {
              user: { select: { fullName: true, isSample: true } },
              skills: { include: { skill: true } },
              portfolioProjects: { select: { id: true } },
              reviews: { select: { rating: true } },
            },
          },
        },
      });

      return res.status(200).json({
        items: applications.map((a) => {
          const rc = a.workerProfile.reviews.length;
          const avg =
            rc > 0
              ? Number((a.workerProfile.reviews.reduce((s, r) => s + r.rating, 0) / rc).toFixed(1))
              : null;
          return {
            id: a.id,
            jobId: a.jobId,
            coverNote: a.coverNote,
            relevantExperienceYears: a.relevantExperienceYears,
            relevantSkills: parseJsonArray(a.relevantSkills),
            expectedAvailability: a.expectedAvailability,
            proposedRate: a.proposedRate,
            matchScore: a.matchScore,
            matchExplanation: parseJsonArray(a.matchExplanation),
            status: a.status,
            createdAt: a.createdAt,
            updatedAt: a.updatedAt,
            worker: {
              workerCode: a.workerProfile.workerCode,
              fullName: a.workerProfile.user.fullName,
              profession: a.workerProfile.profession,
              experienceYears: a.workerProfile.experienceYears,
              city: a.workerProfile.city,
              area: a.workerProfile.publicLocationLevel === 'CITY_AREA' ? a.workerProfile.area : null,
              availabilityStatus: a.workerProfile.availabilityStatus,
              verificationStatus: a.workerProfile.verificationStatus,
              portfolioCount: a.workerProfile.portfolioProjects.length,
              averageRating: avg,
              reviewCount: rc,
              skills: a.workerProfile.skills.map((ws) => ws.skill.name),
            },
          };
        }),
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  '/applications/:applicationId',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const applicationId = String(req.params.applicationId);
      const appRecord = await prisma.jobApplication.findUnique({
        where: { id: applicationId },
        include: {
          job: true,
          workerProfile: { select: { userId: true, workerCode: true } },
          statusHistory: { orderBy: { createdAt: 'asc' } },
        },
      });

      if (!appRecord) return res.status(404).json({ error: 'Application not found' });

      const isWorkerOwner = appRecord.workerProfile.userId === req.user!.id;
      const isCustomerOwner = appRecord.job.customerId === req.user!.id;
      if (!isWorkerOwner && !isCustomerOwner) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      return res.status(200).json({ application: appRecord });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/applications/:applicationId/withdraw',
  requireAuth,
  requireRole('WORKER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const applicationId = String(req.params.applicationId);
      const appRecord = await prisma.jobApplication.findUnique({
        where: { id: applicationId },
        include: { workerProfile: { select: { userId: true } } },
      });

      if (!appRecord) return res.status(404).json({ error: 'Application not found' });
      if (appRecord.workerProfile.userId !== req.user!.id) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      if (!['PENDING', 'SHORTLISTED', 'CONTACTED'].includes(appRecord.status)) {
        return res.status(400).json({ error: `Cannot withdraw application in ${appRecord.status} state` });
      }

      const updated = await prisma.$transaction(async (tx) => {
        const u = await tx.jobApplication.update({
          where: { id: applicationId },
          data: { status: 'WITHDRAWN' },
        });
        await tx.applicationStatusHistory.create({
          data: {
            applicationId,
            fromStatus: appRecord.status,
            toStatus: 'WITHDRAWN',
            changedById: req.user!.id,
            note: 'Withdrawn by worker',
          },
        });
        return u;
      });

      return res.status(200).json({ application: updated });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/applications/:applicationId/status',
  requireAuth,
  requireRole('CUSTOMER'),
  validateBody(statusUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const applicationId = String(req.params.applicationId);
      const appRecord = await prisma.jobApplication.findUnique({
        where: { id: applicationId },
        include: {
          job: true,
          workerProfile: { select: { userId: true } },
        },
      });

      if (!appRecord) return res.status(404).json({ error: 'Application not found' });
      if (appRecord.job.customerId !== req.user!.id) {
        return res.status(403).json({ error: 'Forbidden: you do not own this job' });
      }

      const { status, note } = req.body as z.infer<typeof statusUpdateSchema>;
      if (appRecord.status === 'ACCEPTED') {
        return res.status(409).json({ error: 'Accepted applications cannot be overwritten' });
      }

      const allowed = VALID_TRANSITIONS[appRecord.status] ?? [];
      if (!allowed.includes(status)) {
        return res.status(400).json({
          error: `Invalid status transition from ${appRecord.status} to ${status}`,
        });
      }

      const updated = await prisma.$transaction(async (tx) => {
        const u = await tx.jobApplication.update({
          where: { id: applicationId },
          data: { status },
        });

        await tx.applicationStatusHistory.create({
          data: {
            applicationId,
            fromStatus: appRecord.status,
            toStatus: status,
            changedById: req.user!.id,
            note,
          },
        });

        await tx.notification.create({
          data: {
            userId: appRecord.workerProfile.userId,
            title: `Application ${status}`,
            message: `Your application for "${appRecord.job.title}" is now ${status}.`,
            type: 'JOB_UPDATE',
            linkUrl: `/jobs/${appRecord.jobId}`,
          },
        });

        return u;
      });

      return res.status(200).json({ application: updated });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/applications/:applicationId/accept',
  requireAuth,
  requireRole('CUSTOMER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const applicationId = String(req.params.applicationId);

      const result = await prisma.$transaction(async (tx) => {
        const appRecord = await tx.jobApplication.findUnique({
          where: { id: applicationId },
          include: {
            job: true,
            workerProfile: { select: { id: true, userId: true } },
          },
        });

        if (!appRecord) {
          return { status: 404 as const, body: { error: 'Application not found' } };
        }
        if (appRecord.job.customerId !== req.user!.id) {
          return { status: 403 as const, body: { error: 'Forbidden: you do not own this job' } };
        }
        if (!['PENDING', 'SHORTLISTED', 'CONTACTED'].includes(appRecord.status)) {
          return {
            status: 409 as const,
            body: { error: `Application in ${appRecord.status} state cannot be accepted` },
          };
        }

        const activeAssignments = await tx.jobAssignment.count({
          where: { jobId: appRecord.jobId, status: { in: ['ACTIVE', 'COMPLETED'] } },
        });

        if (activeAssignments >= appRecord.job.workersRequired) {
          return {
            status: 409 as const,
            body: { error: 'All worker positions for this job have already been filled' },
          };
        }

        const updatedApp = await tx.jobApplication.update({
          where: { id: applicationId },
          data: { status: 'ACCEPTED' },
        });

        const assignment = await tx.jobAssignment.create({
          data: {
            jobId: appRecord.jobId,
            applicationId: appRecord.id,
            customerId: req.user!.id,
            workerProfileId: appRecord.workerProfileId,
            agreedRate: appRecord.proposedRate,
            status: 'ACTIVE',
          },
        });

        await tx.applicationStatusHistory.create({
          data: {
            applicationId,
            fromStatus: appRecord.status,
            toStatus: 'ACCEPTED',
            changedById: req.user!.id,
            note: 'Worker selected and hired',
          },
        });

        await tx.notification.create({
          data: {
            userId: appRecord.workerProfile.userId,
            title: 'You Have Been Selected!',
            message: `Congratulations! You were accepted for "${appRecord.job.title}".`,
            type: 'JOB_UPDATE',
            linkUrl: `/jobs/${appRecord.jobId}`,
          },
        });

        await tx.notification.create({
          data: {
            userId: req.user!.id,
            title: 'Hiring Confirmed',
            message: `Worker assigned to "${appRecord.job.title}".`,
            type: 'JOB_UPDATE',
            linkUrl: `/customer/jobs/${appRecord.jobId}/applications`,
          },
        });

        return { status: 200 as const, body: { application: updatedApp, assignment } };
      });

      return res.status(result.status).json(result.body);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
