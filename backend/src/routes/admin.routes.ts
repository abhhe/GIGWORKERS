import { Router, Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { recomputeWorkerKaamScore } from '../services/profileCompletion.service';
import { prisma } from '../utils/db';
import { resolvePrivateDocPath } from '../utils/uploadSecurity';

const router = Router();

const adminRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: { error: 'Too many admin requests, please slow down' },
});

router.use(requireAuth, requireRole('ADMIN'), adminRateLimiter);

const verificationDecisionSchema = z.object({
  status: z.enum([
    'UNDER_REVIEW',
    'ADDITIONAL_INFORMATION_REQUIRED',
    'APPROVED',
    'REJECTED',
  ]),
  reviewNotes: z.string().trim().min(3, 'Please provide review notes').max(600),
  checkedItems: z.string().trim().max(300).default(''),
});

const complaintUpdateSchema = z.object({
  status: z.enum([
    'UNDER_REVIEW',
    'WAITING_FOR_INFORMATION',
    'RESOLVED',
    'REJECTED',
    'CLOSED',
  ]),
  internalNotes: z.string().trim().max(1000).optional(),
  resolutionNotes: z.string().trim().max(1000).optional(),
  note: z.string().trim().max(400).default(''),
});

const userStatusSchema = z.object({
  isActive: z.boolean(),
  reason: z.string().trim().min(4, 'Please provide a reason').max(300),
});

const moderateJobSchema = z.object({
  status: z.enum(['OPEN', 'MODERATED_HIDDEN']),
  reason: z.string().trim().min(4, 'Please provide a moderation reason').max(400),
});

const moderateVisibilitySchema = z.object({
  isHidden: z.boolean(),
  reason: z.string().trim().min(4, 'Please provide a moderation reason').max(400),
});

const VERIFICATION_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['UNDER_REVIEW', 'ADDITIONAL_INFORMATION_REQUIRED', 'APPROVED', 'REJECTED'],
  UNDER_REVIEW: ['ADDITIONAL_INFORMATION_REQUIRED', 'APPROVED', 'REJECTED'],
  ADDITIONAL_INFORMATION_REQUIRED: ['UNDER_REVIEW', 'APPROVED', 'REJECTED'],
};

const COMPLAINT_TRANSITIONS: Record<string, string[]> = {
  OPEN: ['UNDER_REVIEW', 'WAITING_FOR_INFORMATION', 'RESOLVED', 'REJECTED', 'CLOSED'],
  UNDER_REVIEW: ['WAITING_FOR_INFORMATION', 'RESOLVED', 'REJECTED', 'CLOSED'],
  WAITING_FOR_INFORMATION: ['UNDER_REVIEW', 'RESOLVED', 'REJECTED', 'CLOSED'],
  RESOLVED: ['CLOSED'],
  REJECTED: ['CLOSED'],
};

router.get('/stats', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const from = typeof req.query.from === 'string' && req.query.from ? new Date(req.query.from) : null;
    const to = typeof req.query.to === 'string' && req.query.to ? new Date(req.query.to) : null;
    const dateFilter =
      from || to
        ? {
            createdAt: {
              ...(from && !Number.isNaN(from.getTime()) ? { gte: from } : {}),
              ...(to && !Number.isNaN(to.getTime()) ? { lte: to } : {}),
            },
          }
        : {};

    const [
      totalUsers,
      totalWorkers,
      totalCustomers,
      verifiedWorkers,
      pendingVerifications,
      approvedVerifications,
      rejectedVerifications,
      activeJobs,
      pendingApplications,
      completedJobs,
      openComplaints,
      disputedJobs,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.user.count({ where: dateFilter }),
      prisma.workerProfile.count({ where: dateFilter }),
      prisma.customerProfile.count({ where: dateFilter }),
      prisma.workerProfile.count({ where: { verificationStatus: 'VERIFIED' } }),
      prisma.verificationRequest.count({
        where: { status: { in: ['PENDING', 'UNDER_REVIEW', 'ADDITIONAL_INFORMATION_REQUIRED'] } },
      }),
      prisma.verificationRequest.count({ where: { status: 'APPROVED' } }),
      prisma.verificationRequest.count({ where: { status: 'REJECTED' } }),
      prisma.job.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      prisma.jobApplication.count({ where: { status: 'PENDING' } }),
      prisma.job.count({ where: { workStatus: 'COMPLETED' } }),
      prisma.complaint.count({
        where: { status: { in: ['OPEN', 'UNDER_REVIEW', 'WAITING_FOR_INFORMATION'] } },
      }),
      prisma.job.count({ where: { workStatus: 'DISPUTED' } }),
      prisma.auditLog.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { fullName: true, role: true } } },
      }),
    ]);

    return res.status(200).json({
      totalUsers,
      totalWorkers,
      totalCustomers,
      verifiedWorkers,
      pendingVerifications,
      approvedVerifications,
      rejectedVerifications,
      activeJobs,
      pendingApplications,
      completedJobs,
      openComplaints,
      disputedJobs,
      recentActivity: recentAuditLogs,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/users', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const role = typeof req.query.role === 'string' ? req.query.role.trim().toUpperCase() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const skip = (page - 1) * limit;

    const where = {
      ...(role && ['WORKER', 'CUSTOMER', 'ADMIN'].includes(role) ? { role } : {}),
      ...(q
        ? {
            OR: [
              { fullName: { contains: q } },
              { email: { contains: q } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
          isSample: true,
          createdAt: true,
          workerProfile: {
            select: { workerCode: true, profession: true, verificationStatus: true },
          },
          customerProfile: {
            select: { customerType: true, city: true },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return res.status(200).json({
      items,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/users/:id/status',
  validateBody(userStatusSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetId = String(req.params.id);
      if (targetId === req.user!.id) {
        return res.status(400).json({ error: 'Administrators cannot deactivate their own account' });
      }

      const existing = await prisma.user.findUnique({ where: { id: targetId } });
      if (!existing) return res.status(404).json({ error: 'User not found' });

      const { isActive, reason } = req.body as z.infer<typeof userStatusSchema>;

      const updated = await prisma.$transaction(async (tx) => {
        const u = await tx.user.update({
          where: { id: targetId },
          data: { isActive },
          select: { id: true, fullName: true, role: true, isActive: true },
        });

        await tx.auditLog.create({
          data: {
            actorId: req.user!.id,
            action: isActive ? 'REACTIVATE_USER' : 'RESTRICT_USER',
            entityType: 'User',
            entityId: targetId,
            details: JSON.stringify({
              before: { isActive: existing.isActive },
              after: { isActive },
              reason,
            }),
          },
        });

        return u;
      });

      return res.status(200).json({ user: updated });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/verifications', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const skip = (page - 1) * limit;

    const where = status ? { status } : {};

    const [items, total] = await Promise.all([
      prisma.verificationRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          workerProfile: {
            select: {
              id: true,
              workerCode: true,
              profession: true,
              city: true,
              verificationStatus: true,
              user: { select: { fullName: true } },
            },
          },
          history: { orderBy: { createdAt: 'asc' } },
        },
      }),
      prisma.verificationRequest.count({ where }),
    ]);

    return res.status(200).json({
      items: items.map((vr) => ({
        id: vr.id,
        documentType: vr.documentType,
        hasDocument: Boolean(vr.documentUrl),
        notes: vr.notes,
        checkedItems: vr.checkedItems,
        status: vr.status,
        reviewNotes: vr.reviewNotes,
        createdAt: vr.createdAt,
        reviewedAt: vr.reviewedAt,
        worker: {
          workerCode: vr.workerProfile.workerCode,
          fullName: vr.workerProfile.user.fullName,
          profession: vr.workerProfile.profession,
          city: vr.workerProfile.city,
          verificationStatus: vr.workerProfile.verificationStatus,
        },
        history: vr.history,
      })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/verifications/:id/document', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const vr = await prisma.verificationRequest.findUnique({
      where: { id },
      select: { documentUrl: true },
    });
    if (!vr || !vr.documentUrl) {
      return res.status(404).json({ error: 'Verification document not found' });
    }
    const filePath = resolvePrivateDocPath(vr.documentUrl);
    if (!filePath) {
      return res.status(404).json({ error: 'Document file missing on disk' });
    }
    return res.sendFile(filePath);
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/verifications/:id',
  validateBody(verificationDecisionSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.verificationRequest.findUnique({
        where: { id },
        include: { workerProfile: { select: { id: true, userId: true } } },
      });
      if (!existing) return res.status(404).json({ error: 'Verification request not found' });

      const { status, reviewNotes, checkedItems } = req.body as z.infer<
        typeof verificationDecisionSchema
      >;

      const allowed = VERIFICATION_TRANSITIONS[existing.status] ?? [];
      if (!allowed.includes(status)) {
        return res.status(400).json({
          error: `Invalid verification transition from ${existing.status} to ${status}`,
        });
      }

      const workerVerifStatus =
        status === 'APPROVED'
          ? 'VERIFIED'
          : status === 'REJECTED'
            ? 'REJECTED'
            : 'PENDING';

      const updated = await prisma.$transaction(async (tx) => {
        const vr = await tx.verificationRequest.update({
          where: { id },
          data: {
            status,
            reviewNotes,
            checkedItems: checkedItems || existing.checkedItems,
            reviewedById: req.user!.id,
            reviewedAt: new Date(),
          },
        });

        await tx.verificationHistory.create({
          data: {
            verificationRequestId: id,
            fromStatus: existing.status,
            toStatus: status,
            actorId: req.user!.id,
            note: reviewNotes,
          },
        });

        await tx.workerProfile.update({
          where: { id: existing.workerProfileId },
          data: { verificationStatus: workerVerifStatus },
        });

        await tx.notification.create({
          data: {
            userId: existing.workerProfile.userId,
            title: `Verification ${status}`,
            message: `Your verification request is now ${status}. Note: ${reviewNotes}`,
            type: 'VERIFICATION',
            linkUrl: '/worker/settings',
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: req.user!.id,
            action: `VERIFICATION_${status}`,
            entityType: 'VerificationRequest',
            entityId: id,
            details: JSON.stringify({
              before: existing.status,
              after: status,
              checkedItems,
              reason: reviewNotes,
            }),
          },
        });

        return vr;
      });

      await recomputeWorkerKaamScore(existing.workerProfileId);

      return res.status(200).json({ verificationRequest: updated });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/complaints', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const skip = (page - 1) * limit;
    const where = status ? { status } : {};

    const [items, total] = await Promise.all([
      prisma.complaint.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          reporter: { select: { id: true, fullName: true, role: true } },
          job: { select: { id: true, title: true, status: true, workStatus: true } },
          history: { orderBy: { createdAt: 'asc' } },
        },
      }),
      prisma.complaint.count({ where }),
    ]);

    return res.status(200).json({
      items,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/complaints/:id',
  validateBody(complaintUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.complaint.findUnique({ where: { id } });
      if (!existing) return res.status(404).json({ error: 'Complaint not found' });

      const data = req.body as z.infer<typeof complaintUpdateSchema>;
      const allowed = COMPLAINT_TRANSITIONS[existing.status] ?? [];
      if (!allowed.includes(data.status)) {
        return res.status(400).json({
          error: `Invalid complaint transition from ${existing.status} to ${data.status}`,
        });
      }

      const updated = await prisma.$transaction(async (tx) => {
        const c = await tx.complaint.update({
          where: { id },
          data: {
            status: data.status,
            ...(data.internalNotes !== undefined ? { internalNotes: data.internalNotes } : {}),
            ...(data.resolutionNotes !== undefined
              ? { resolutionNotes: data.resolutionNotes }
              : {}),
            resolvedById: ['RESOLVED', 'REJECTED', 'CLOSED'].includes(data.status)
              ? req.user!.id
              : existing.resolvedById,
          },
        });

        await tx.complaintHistory.create({
          data: {
            complaintId: id,
            fromStatus: existing.status,
            toStatus: data.status,
            actorId: req.user!.id,
            note: data.note || data.resolutionNotes || `Status changed to ${data.status}`,
            isInternal: false,
          },
        });

        if (data.internalNotes) {
          await tx.complaintHistory.create({
            data: {
              complaintId: id,
              fromStatus: data.status,
              toStatus: data.status,
              actorId: req.user!.id,
              note: data.internalNotes,
              isInternal: true,
            },
          });
        }

        await tx.auditLog.create({
          data: {
            actorId: req.user!.id,
            action: `COMPLAINT_${data.status}`,
            entityType: 'Complaint',
            entityId: id,
            details: JSON.stringify({
              before: existing.status,
              after: data.status,
              reason: data.resolutionNotes || data.note,
            }),
          },
        });

        return c;
      });

      return res.status(200).json({ complaint: updated });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/disputes', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await prisma.job.findMany({
      where: { workStatus: 'DISPUTED' },
      orderBy: { updatedAt: 'desc' },
      include: {
        customer: { select: { id: true, fullName: true } },
        assignments: {
          include: { workerProfile: { include: { user: { select: { fullName: true } } } } },
        },
      },
    });
    return res.status(200).json({ items });
  } catch (err) {
    return next(err);
  }
});

router.get('/jobs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const skip = (page - 1) * limit;
    const where = status ? { status } : {};

    const [items, total] = await Promise.all([
      prisma.job.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { fullName: true } },
          _count: { select: { applications: true } },
        },
      }),
      prisma.job.count({ where }),
    ]);

    return res.status(200).json({
      items,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/jobs/:id/moderate',
  validateBody(moderateJobSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.job.findUnique({ where: { id } });
      if (!existing) return res.status(404).json({ error: 'Job not found' });

      const { status, reason } = req.body as z.infer<typeof moderateJobSchema>;

      const updated = await prisma.$transaction(async (tx) => {
        const j = await tx.job.update({
          where: { id },
          data: { status },
        });

        await tx.moderationAction.create({
          data: {
            adminId: req.user!.id,
            targetType: 'JOB',
            targetId: id,
            action: status === 'MODERATED_HIDDEN' ? 'HIDE' : 'RESTORE',
            reason,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: req.user!.id,
            action: 'MODERATE_JOB',
            entityType: 'Job',
            entityId: id,
            details: JSON.stringify({ before: existing.status, after: status, reason }),
          },
        });

        return j;
      });

      return res.status(200).json({ job: updated });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/moderation/reported', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [reportedReviews, moderatedJobs, moderationHistory] = await Promise.all([
      prisma.review.findMany({
        where: { OR: [{ isReported: true }, { isHidden: true }] },
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { fullName: true } },
          workerProfile: { select: { workerCode: true, user: { select: { fullName: true } } } },
        },
      }),
      prisma.job.findMany({
        where: { status: 'MODERATED_HIDDEN' },
        orderBy: { updatedAt: 'desc' },
        select: { id: true, title: true, tradeCategory: true, city: true, status: true },
      }),
      prisma.moderationAction.findMany({
        take: 30,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return res.status(200).json({
      reportedReviews,
      moderatedJobs,
      moderationHistory,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/reviews/:id/moderate',
  validateBody(moderateVisibilitySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.review.findUnique({ where: { id } });
      if (!existing) return res.status(404).json({ error: 'Review not found' });

      const { isHidden, reason } = req.body as z.infer<typeof moderateVisibilitySchema>;
      const updated = await prisma.$transaction(async (tx) => {
        const r = await tx.review.update({
          where: { id },
          data: { isHidden },
        });
        await tx.moderationAction.create({
          data: {
            adminId: req.user!.id,
            targetType: 'REVIEW',
            targetId: id,
            action: isHidden ? 'HIDE' : 'RESTORE',
            reason,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: req.user!.id,
            action: 'MODERATE_REVIEW',
            entityType: 'Review',
            entityId: id,
            details: JSON.stringify({ before: existing.isHidden, after: isHidden, reason }),
          },
        });
        return r;
      });

      return res.status(200).json({ review: updated });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/projects/:id/moderate',
  validateBody(moderateVisibilitySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.portfolioProject.findUnique({ where: { id } });
      if (!existing) return res.status(404).json({ error: 'Project not found' });

      const { isHidden, reason } = req.body as z.infer<typeof moderateVisibilitySchema>;
      const updated = await prisma.$transaction(async (tx) => {
        const p = await tx.portfolioProject.update({
          where: { id },
          data: { isHidden },
        });
        await tx.moderationAction.create({
          data: {
            adminId: req.user!.id,
            targetType: 'PORTFOLIO_PROJECT',
            targetId: id,
            action: isHidden ? 'HIDE' : 'RESTORE',
            reason,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: req.user!.id,
            action: 'MODERATE_PROJECT',
            entityType: 'PortfolioProject',
            entityId: id,
            details: JSON.stringify({ before: existing.isHidden, after: isHidden, reason }),
          },
        });
        return p;
      });

      return res.status(200).json({ project: updated });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/audit-logs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const action = typeof req.query.action === 'string' ? req.query.action.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const where = action ? { action: { contains: action } } : {};

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          actor: {
            select: { id: true, fullName: true, email: true, role: true },
          },
        },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return res.status(200).json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
