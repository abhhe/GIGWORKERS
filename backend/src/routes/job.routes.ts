import { Router, Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { evaluateWorkerMatch } from '../services/matching.service';
import { recomputeWorkerKaamScore } from '../services/profileCompletion.service';
import { prisma } from '../utils/db';
import { parseJsonArray } from '../utils/sanitize';

const router = Router();

const jobBodySchema = z.object({
  title: z.string().trim().min(4, 'Job title must be at least 4 characters').max(140),
  description: z.string().trim().min(15, 'Description must be at least 15 characters').max(3000),
  tradeCategory: z.string().trim().min(2, 'Profession required').max(80),
  requiredSkills: z.array(z.string().trim().min(1).max(80)).max(15).default([]),
  state: z.string().trim().max(80).default(''),
  district: z.string().trim().max(80).default(''),
  city: z.string().trim().min(2, 'City is required').max(80),
  area: z.string().trim().max(100).default(''),
  workType: z.enum(['ONE_TIME', 'DAILY', 'CONTRACT', 'LONG_TERM']).default('ONE_TIME'),
  budgetMin: z.coerce.number().int().min(0).nullable().optional(),
  budgetMax: z.coerce.number().int().min(0).nullable().optional(),
  budgetType: z.enum(['FIXED', 'DAILY', 'HOURLY', 'NEGOTIABLE']).default('FIXED'),
  expectedStartDate: z.string().trim().max(40).default(''),
  expectedDuration: z.string().trim().max(60).default(''),
  workersRequired: z.coerce.number().int().min(1).max(50).default(1),
  minExperienceYears: z.coerce.number().int().min(0).max(50).default(0),
  urgency: z.enum(['IMMEDIATE', 'NORMAL', 'FLEXIBLE']).default('NORMAL'),
  applicationDeadline: z.string().trim().max(40).default(''),
  contactPreference: z.enum(['PLATFORM_ENQUIRY', 'PHONE', 'EMAIL']).default('PLATFORM_ENQUIRY'),
  status: z.enum(['DRAFT', 'OPEN']).default('OPEN'),
});

const updateJobSchema = jobBodySchema.partial();

const updateJobStatusSchema = z.object({
  status: z.enum(['OPEN', 'PAUSED', 'CLOSED', 'CANCELLED']),
  reason: z.string().trim().max(300).default(''),
});

const reasonSchema = z.object({
  reason: z.string().trim().min(5, 'Please provide a reason').max(500),
});

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'Please write a brief review').max(1000),
  applicationId: z.string().uuid().optional(),
});

async function resolveSkillIds(skillNames: string[], category: string): Promise<string[]> {
  const ids: string[] = [];
  for (const rawName of skillNames) {
    const name = rawName.trim();
    if (!name) continue;
    let skill = await prisma.skill.findUnique({ where: { name } });
    if (!skill) {
      skill = await prisma.skill.create({ data: { name, category } });
    }
    ids.push(skill.id);
  }
  return Array.from(new Set(ids));
}

function formatJob(job: {
  id: string;
  customerId: string;
  title: string;
  description: string;
  tradeCategory: string;
  state: string;
  district: string;
  city: string;
  area: string;
  workType: string;
  budgetMin: number | null;
  budgetMax: number | null;
  budgetType: string;
  expectedStartDate: string;
  expectedDuration: string;
  workersRequired: number;
  minExperienceYears: number;
  urgency: string;
  applicationDeadline: string;
  contactPreference: string;
  status: string;
  workStatus: string;
  completionRequestedBy: string | null;
  cancellationReason: string | null;
  disputeReason: string | null;
  isSample: boolean;
  createdAt: Date;
  updatedAt: Date;
  customer?: { fullName: string; customerProfile?: { customerType: string; city: string } | null };
  requiredSkills?: Array<{ skill: { id: string; name: string; category: string } }>;
  _count?: { applications: number; assignments: number };
}) {
  return {
    id: job.id,
    title: job.title,
    description: job.description,
    tradeCategory: job.tradeCategory,
    state: job.state,
    district: job.district,
    city: job.city,
    area: job.area,
    workType: job.workType,
    budgetMin: job.budgetMin,
    budgetMax: job.budgetMax,
    budgetType: job.budgetType,
    expectedStartDate: job.expectedStartDate,
    expectedDuration: job.expectedDuration,
    workersRequired: job.workersRequired,
    minExperienceYears: job.minExperienceYears,
    urgency: job.urgency,
    applicationDeadline: job.applicationDeadline,
    contactPreference: job.contactPreference,
    status: job.status,
    workStatus: job.workStatus,
    completionRequestedBy: job.completionRequestedBy,
    cancellationReason: job.cancellationReason,
    disputeReason: job.disputeReason,
    isSample: job.isSample,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    customer: job.customer
      ? {
          fullName: job.customer.fullName,
          customerType: job.customer.customerProfile?.customerType ?? 'INDIVIDUAL',
          city: job.customer.customerProfile?.city ?? job.city,
        }
      : undefined,
    requiredSkills: job.requiredSkills?.map((js) => js.skill) ?? [],
    applicationCount: job._count?.applications ?? 0,
    assignmentCount: job._count?.assignments ?? 0,
  };
}

router.post(
  '/',
  requireAuth,
  requireRole('CUSTOMER'),
  validateBody(jobBodySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = req.body as z.infer<typeof jobBodySchema>;
      const skillIds = await resolveSkillIds(data.requiredSkills, data.tradeCategory);

      const job = await prisma.$transaction(async (tx) => {
        const created = await tx.job.create({
          data: {
            customerId: req.user!.id,
            title: data.title,
            description: data.description,
            tradeCategory: data.tradeCategory,
            state: data.state,
            district: data.district,
            city: data.city,
            area: data.area,
            workType: data.workType,
            budgetMin: data.budgetMin ?? null,
            budgetMax: data.budgetMax ?? null,
            budgetType: data.budgetType,
            expectedStartDate: data.expectedStartDate,
            expectedDuration: data.expectedDuration,
            workersRequired: data.workersRequired,
            minExperienceYears: data.minExperienceYears,
            urgency: data.urgency,
            applicationDeadline: data.applicationDeadline,
            contactPreference: data.contactPreference,
            status: data.status,
            requiredSkills: {
              create: skillIds.map((skillId) => ({ skillId })),
            },
          },
          include: {
            customer: { select: { fullName: true, customerProfile: { select: { customerType: true, city: true } } } },
            requiredSkills: { include: { skill: true } },
            _count: { select: { applications: true, assignments: true } },
          },
        });

        await tx.jobStatusHistory.create({
          data: {
            jobId: created.id,
            fromStatus: 'NONE',
            toStatus: created.status,
            changedById: req.user!.id,
            reason: 'Job created',
          },
        });

        return created;
      });

      return res.status(201).json({ job: formatJob(job) });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const profession = typeof req.query.profession === 'string' ? req.query.profession.trim() : '';
    const skill = typeof req.query.skill === 'string' ? req.query.skill.trim() : '';
    const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    const area = typeof req.query.area === 'string' ? req.query.area.trim() : '';
    const workType = typeof req.query.workType === 'string' ? req.query.workType.trim() : '';
    const urgency = typeof req.query.urgency === 'string' ? req.query.urgency.trim() : '';
    const minBudget = req.query.minBudget ? Number(req.query.minBudget) : undefined;
    const maxExperience = req.query.maxExperience ? Number(req.query.maxExperience) : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'recent';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

    const where: Prisma.JobWhereInput = {
      status: 'OPEN',
      ...(profession ? { tradeCategory: { contains: profession } } : {}),
      ...(city ? { city: { contains: city } } : {}),
      ...(area ? { area: { contains: area } } : {}),
      ...(workType ? { workType } : {}),
      ...(urgency ? { urgency } : {}),
      ...(maxExperience !== undefined && !Number.isNaN(maxExperience)
        ? { minExperienceYears: { lte: maxExperience } }
        : {}),
      ...(minBudget !== undefined && !Number.isNaN(minBudget)
        ? { OR: [{ budgetMax: { gte: minBudget } }, { budgetMin: { gte: minBudget } }] }
        : {}),
      ...(skill ? { requiredSkills: { some: { skill: { name: { contains: skill } } } } } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { description: { contains: q } },
              { tradeCategory: { contains: q } },
              { city: { contains: q } },
            ],
          }
        : {}),
    };

    const jobs = await prisma.job.findMany({
      where,
      take: 200,
      include: {
        customer: { select: { fullName: true, customerProfile: { select: { customerType: true, city: true } } } },
        requiredSkills: { include: { skill: true } },
        _count: { select: { applications: true, assignments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    let workerCtx: {
      profession: string;
      skills: string[];
      specializations: string[];
      city: string;
      area: string;
      state: string;
      experienceYears: number;
      availabilityStatus: string;
      verificationStatus: string;
      averageRating: number | null;
      reviewCount: number;
    } | null = null;

    if (req.user?.role === 'WORKER') {
      const wp = await prisma.workerProfile.findUnique({
        where: { userId: req.user.id },
        include: { skills: { include: { skill: true } }, reviews: { select: { rating: true } } },
      });
      if (wp) {
        const rc = wp.reviews.length;
        workerCtx = {
          profession: wp.profession,
          skills: wp.skills.map((s) => s.skill.name),
          specializations: parseJsonArray(wp.specializations),
          city: wp.city,
          area: wp.area,
          state: wp.state,
          experienceYears: wp.experienceYears,
          availabilityStatus: wp.availabilityStatus,
          verificationStatus: wp.verificationStatus,
          averageRating: rc > 0 ? wp.reviews.reduce((a, b) => a + b.rating, 0) / rc : null,
          reviewCount: rc,
        };
      }
    }

    const enriched = jobs.map((j) => {
      const formatted = formatJob(j);
      const match = workerCtx
        ? evaluateWorkerMatch(workerCtx, {
            profession: j.tradeCategory,
            requiredSkills: j.requiredSkills.map((rs) => rs.skill.name),
            city: j.city,
            area: j.area,
            state: j.state,
            minExperienceYears: j.minExperienceYears,
          })
        : null;
      return { ...formatted, match };
    });

    if (sort === 'relevance' && workerCtx) {
      enriched.sort((a, b) => (b.match?.score ?? 0) - (a.match?.score ?? 0));
    }

    const total = enriched.length;
    const start = (page - 1) * limit;
    const items = enriched.slice(start, start + limit);

    return res.status(200).json({
      items,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/:jobId', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const jobId = String(req.params.jobId);
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        customer: { select: { fullName: true, customerProfile: { select: { customerType: true, city: true } } } },
        requiredSkills: { include: { skill: true } },
        assignments: {
          include: {
            workerProfile: {
              include: { user: { select: { fullName: true } } },
            },
          },
        },
        reviews: true,
        _count: { select: { applications: true, assignments: true } },
      },
    });

    if (!job || job.status === 'MODERATED_HIDDEN') {
      return res.status(404).json({ error: 'Job not found' });
    }

    if (job.status === 'DRAFT' && req.user?.id !== job.customerId) {
      return res.status(404).json({ error: 'Job not found' });
    }

    let canApply = false;
    let cannotApplyReason: string | null = null;
    let myApplicationId: string | null = null;

    if (!req.user) {
      cannotApplyReason = 'Sign in as a Worker to apply for this job.';
    } else if (req.user.role !== 'WORKER') {
      cannotApplyReason = 'Only Worker accounts can apply for jobs.';
    } else if (job.customerId === req.user.id) {
      cannotApplyReason = 'You cannot apply to your own job.';
    } else if (job.status !== 'OPEN') {
      cannotApplyReason = `This job is currently ${job.status} and not accepting applications.`;
    } else {
      const wp = await prisma.workerProfile.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });
      if (wp) {
        const existingApp = await prisma.jobApplication.findUnique({
          where: { jobId_workerProfileId: { jobId: job.id, workerProfileId: wp.id } },
        });
        if (existingApp && existingApp.status !== 'WITHDRAWN') {
          myApplicationId = existingApp.id;
          cannotApplyReason = `You have already applied (status: ${existingApp.status}).`;
        } else {
          canApply = true;
        }
      }
    }

    return res.status(200).json({
      job: {
        ...formatJob(job),
        assignments: job.assignments.map((a) => ({
          id: a.id,
          workerCode: a.workerProfile.workerCode,
          workerName: a.workerProfile.user.fullName,
          agreedRate: a.agreedRate,
          status: a.status,
          assignedAt: a.assignedAt,
        })),
        hasReview: job.reviews.length > 0,
      },
      canApply,
      cannotApplyReason,
      myApplicationId,
    });
  } catch (err) {
    return next(err);
  }
});

router.put(
  '/:jobId',
  requireAuth,
  requireRole('CUSTOMER'),
  validateBody(updateJobSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const jobId = String(req.params.jobId);
      const existing = await prisma.job.findUnique({ where: { id: jobId } });
      if (!existing) return res.status(404).json({ error: 'Job not found' });
      if (existing.customerId !== req.user!.id) {
        return res.status(403).json({ error: 'Forbidden: you do not own this job' });
      }

      const data = req.body as z.infer<typeof updateJobSchema>;
      let skillIds: string[] | undefined;
      if (data.requiredSkills !== undefined) {
        skillIds = await resolveSkillIds(
          data.requiredSkills,
          data.tradeCategory ?? existing.tradeCategory
        );
      }

      const updated = await prisma.$transaction(async (tx) => {
        if (skillIds !== undefined) {
          await tx.jobSkill.deleteMany({ where: { jobId } });
          if (skillIds.length > 0) {
            await tx.jobSkill.createMany({
              data: skillIds.map((skillId) => ({ jobId, skillId })),
            });
          }
        }

        return tx.job.update({
          where: { id: jobId },
          data: {
            ...(data.title !== undefined ? { title: data.title } : {}),
            ...(data.description !== undefined ? { description: data.description } : {}),
            ...(data.tradeCategory !== undefined ? { tradeCategory: data.tradeCategory } : {}),
            ...(data.state !== undefined ? { state: data.state } : {}),
            ...(data.district !== undefined ? { district: data.district } : {}),
            ...(data.city !== undefined ? { city: data.city } : {}),
            ...(data.area !== undefined ? { area: data.area } : {}),
            ...(data.workType !== undefined ? { workType: data.workType } : {}),
            ...(data.budgetMin !== undefined ? { budgetMin: data.budgetMin } : {}),
            ...(data.budgetMax !== undefined ? { budgetMax: data.budgetMax } : {}),
            ...(data.budgetType !== undefined ? { budgetType: data.budgetType } : {}),
            ...(data.expectedStartDate !== undefined ? { expectedStartDate: data.expectedStartDate } : {}),
            ...(data.expectedDuration !== undefined ? { expectedDuration: data.expectedDuration } : {}),
            ...(data.workersRequired !== undefined ? { workersRequired: data.workersRequired } : {}),
            ...(data.minExperienceYears !== undefined ? { minExperienceYears: data.minExperienceYears } : {}),
            ...(data.urgency !== undefined ? { urgency: data.urgency } : {}),
            ...(data.applicationDeadline !== undefined ? { applicationDeadline: data.applicationDeadline } : {}),
            ...(data.contactPreference !== undefined ? { contactPreference: data.contactPreference } : {}),
            ...(data.status !== undefined ? { status: data.status } : {}),
          },
          include: {
            customer: { select: { fullName: true, customerProfile: { select: { customerType: true, city: true } } } },
            requiredSkills: { include: { skill: true } },
            _count: { select: { applications: true, assignments: true } },
          },
        });
      });

      return res.status(200).json({ job: formatJob(updated) });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:jobId/status',
  requireAuth,
  requireRole('CUSTOMER'),
  validateBody(updateJobStatusSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const jobId = String(req.params.jobId);
      const existing = await prisma.job.findUnique({ where: { id: jobId } });
      if (!existing) return res.status(404).json({ error: 'Job not found' });
      if (existing.customerId !== req.user!.id) {
        return res.status(403).json({ error: 'Forbidden: you do not own this job' });
      }

      const { status, reason } = req.body as z.infer<typeof updateJobStatusSchema>;
      const updated = await prisma.$transaction(async (tx) => {
        const job = await tx.job.update({
          where: { id: jobId },
          data: {
            status,
            ...(status === 'CANCELLED' ? { workStatus: 'CANCELLED', cancellationReason: reason } : {}),
          },
        });

        await tx.jobStatusHistory.create({
          data: {
            jobId,
            fromStatus: existing.status,
            toStatus: status,
            changedById: req.user!.id,
            reason,
          },
        });

        return job;
      });

      return res.status(200).json({ job: updated });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete(
  '/:jobId',
  requireAuth,
  requireRole('CUSTOMER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const jobId = String(req.params.jobId);
      const existing = await prisma.job.findUnique({ where: { id: jobId } });
      if (!existing) return res.status(404).json({ error: 'Job not found' });
      if (existing.customerId !== req.user!.id) {
        return res.status(403).json({ error: 'Forbidden: you do not own this job' });
      }
      if (existing.status !== 'DRAFT') {
        return res.status(400).json({ error: 'Only DRAFT jobs can be deleted; close published jobs instead' });
      }

      await prisma.job.delete({ where: { id: jobId } });
      return res.status(200).json({ message: 'Draft job deleted' });
    } catch (err) {
      return next(err);
    }
  }
);

async function verifyJobParticipant(jobId: string, userId: string, role: string) {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    include: {
      assignments: {
        where: { status: 'ACTIVE' },
        include: { workerProfile: { select: { id: true, userId: true } } },
      },
    },
  });
  if (!job) return { error: 404 as const, message: 'Job not found', job: null };

  const isOwner = role === 'CUSTOMER' && job.customerId === userId;
  const isAssignedWorker =
    role === 'WORKER' && job.assignments.some((a) => a.workerProfile.userId === userId);

  if (!isOwner && !isAssignedWorker) {
    return { error: 403 as const, message: 'Forbidden: not a participant of this job', job: null };
  }
  return { error: null, message: '', job };
}

router.post('/:jobId/start', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const check = await verifyJobParticipant(String(req.params.jobId), req.user!.id, req.user!.role);
    if (check.error || !check.job) {
      return res.status(check.error || 404).json({ error: check.message });
    }
    const job = check.job;
    if (job.assignments.length === 0) {
      return res.status(400).json({ error: 'Cannot start work before a worker is accepted' });
    }
    if (job.workStatus !== 'NOT_STARTED') {
      return res.status(400).json({ error: `Cannot start work from state ${job.workStatus}` });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const j = await tx.job.update({
        where: { id: job.id },
        data: { workStatus: 'IN_PROGRESS', status: 'IN_PROGRESS' },
      });

      const targetUserIds =
        req.user!.role === 'CUSTOMER'
          ? job.assignments.map((a) => a.workerProfile.userId)
          : [job.customerId];

      for (const uid of targetUserIds) {
        await tx.notification.create({
          data: {
            userId: uid,
            title: 'Work Started',
            message: `Work has commenced on "${job.title}".`,
            type: 'JOB_UPDATE',
            linkUrl: `/jobs/${job.id}`,
          },
        });
      }
      return j;
    });

    return res.status(200).json({ job: updated });
  } catch (err) {
    return next(err);
  }
});

router.post('/:jobId/completion-request', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const check = await verifyJobParticipant(String(req.params.jobId), req.user!.id, req.user!.role);
    if (check.error || !check.job) {
      return res.status(check.error || 404).json({ error: check.message });
    }
    const job = check.job;
    if (job.workStatus !== 'IN_PROGRESS') {
      return res.status(400).json({ error: 'Work must be IN_PROGRESS to request completion' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const j = await tx.job.update({
        where: { id: job.id },
        data: {
          workStatus: 'COMPLETION_REQUESTED',
          completionRequestedBy: req.user!.role,
        },
      });

      const targetUserIds =
        req.user!.role === 'CUSTOMER'
          ? job.assignments.map((a) => a.workerProfile.userId)
          : [job.customerId];

      for (const uid of targetUserIds) {
        await tx.notification.create({
          data: {
            userId: uid,
            title: 'Completion Confirmation Requested',
            message: `Completion confirmation was requested for "${job.title}".`,
            type: 'JOB_UPDATE',
            linkUrl: `/jobs/${job.id}`,
          },
        });
      }
      return j;
    });

    return res.status(200).json({ job: updated });
  } catch (err) {
    return next(err);
  }
});

router.post('/:jobId/completion-confirm', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const check = await verifyJobParticipant(String(req.params.jobId), req.user!.id, req.user!.role);
    if (check.error || !check.job) {
      return res.status(check.error || 404).json({ error: check.message });
    }
    const job = check.job;
    if (job.workStatus !== 'COMPLETION_REQUESTED') {
      return res.status(400).json({ error: 'Completion has not been requested for this job' });
    }
    if (job.completionRequestedBy === req.user!.role) {
      return res.status(400).json({ error: 'The other party must confirm completion' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const j = await tx.job.update({
        where: { id: job.id },
        data: { workStatus: 'COMPLETED', status: 'COMPLETED' },
      });

      for (const assignment of job.assignments) {
        await tx.jobAssignment.update({
          where: { id: assignment.id },
          data: { status: 'COMPLETED' },
        });

        await tx.jobCompletion.upsert({
          where: { applicationId: assignment.applicationId },
          update: {},
          create: {
            jobId: job.id,
            applicationId: assignment.applicationId,
            customerId: job.customerId,
            workerProfileId: assignment.workerProfileId,
            notes: 'Confirmed by both parties',
          },
        });

        await tx.notification.create({
          data: {
            userId: assignment.workerProfile.userId,
            title: 'Job Completed',
            message: `"${job.title}" has been confirmed as completed!`,
            type: 'JOB_UPDATE',
            linkUrl: `/jobs/${job.id}`,
          },
        });
      }

      await tx.notification.create({
        data: {
          userId: job.customerId,
          title: 'Job Completed',
          message: `"${job.title}" is now marked completed. You can submit a review.`,
          type: 'JOB_UPDATE',
          linkUrl: `/jobs/${job.id}`,
        },
      });

      return j;
    });

    for (const assignment of job.assignments) {
      await recomputeWorkerKaamScore(assignment.workerProfileId);
    }

    return res.status(200).json({ job: updated });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/:jobId/dispute',
  requireAuth,
  validateBody(reasonSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const check = await verifyJobParticipant(String(req.params.jobId), req.user!.id, req.user!.role);
      if (check.error || !check.job) {
        return res.status(check.error || 404).json({ error: check.message });
      }
      const job = check.job;
      const { reason } = req.body as z.infer<typeof reasonSchema>;

      const updated = await prisma.job.update({
        where: { id: job.id },
        data: { workStatus: 'DISPUTED', disputeReason: reason },
      });

      return res.status(200).json({ job: updated });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/:jobId/reviews',
  requireAuth,
  requireRole('CUSTOMER'),
  validateBody(reviewSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const jobId = String(req.params.jobId);
      const job = await prisma.job.findUnique({
        where: { id: jobId },
        include: {
          assignments: {
            where: { status: 'COMPLETED' },
            include: { workerProfile: { select: { id: true, userId: true } } },
          },
          reviews: true,
        },
      });

      if (!job) return res.status(404).json({ error: 'Job not found' });
      if (job.customerId !== req.user!.id) {
        return res.status(403).json({ error: 'Forbidden: you do not own this job' });
      }
      if (job.workStatus !== 'COMPLETED' || job.assignments.length === 0) {
        return res.status(400).json({ error: 'Reviews can only be submitted for confirmed completed jobs' });
      }

      const { rating, comment, applicationId } = req.body as z.infer<typeof reviewSchema>;
      const targetAssignment = applicationId
        ? job.assignments.find((a) => a.applicationId === applicationId)
        : job.assignments[0];

      if (!targetAssignment) {
        return res.status(404).json({ error: 'Completed assignment not found for this job' });
      }

      const alreadyReviewed = job.reviews.some(
        (r) => r.applicationId === targetAssignment.applicationId
      );
      if (alreadyReviewed) {
        return res.status(409).json({ error: 'A review has already been submitted for this assignment' });
      }

      const review = await prisma.$transaction(async (tx) => {
        const created = await tx.review.create({
          data: {
            jobId: job.id,
            applicationId: targetAssignment.applicationId,
            customerId: req.user!.id,
            workerProfileId: targetAssignment.workerProfileId,
            rating,
            comment,
            isCustomerConfirmed: true,
          },
        });

        await tx.notification.create({
          data: {
            userId: targetAssignment.workerProfile.userId,
            title: 'New Customer Review',
            message: `You received a ${rating}/5 review for "${job.title}".`,
            type: 'REVIEW',
            linkUrl: `/jobs/${job.id}`,
          },
        });

        return created;
      });

      await recomputeWorkerKaamScore(targetAssignment.workerProfileId);

      return res.status(201).json({ review });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
