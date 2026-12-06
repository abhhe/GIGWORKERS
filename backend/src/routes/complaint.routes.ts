import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { prisma } from '../utils/db';

const router = Router();

const createComplaintSchema = z.object({
  category: z.enum(['GENERAL', 'PAYMENT', 'BEHAVIOUR', 'FAKE_PROFILE', 'SAFETY']).default('GENERAL'),
  reason: z.string().trim().min(4, 'Reason must be at least 4 characters').max(150),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  jobId: z.string().uuid().optional(),
  targetUserId: z.string().uuid().optional(),
});

const reportReviewSchema = z.object({
  reason: z.string().trim().min(5, 'Please provide a reason for reporting').max(300),
});

router.post(
  '/complaints',
  requireAuth,
  requireRole('WORKER', 'CUSTOMER'),
  validateBody(createComplaintSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = req.body as z.infer<typeof createComplaintSchema>;

      const complaint = await prisma.$transaction(async (tx) => {
        const created = await tx.complaint.create({
          data: {
            reporterId: req.user!.id,
            category: data.category,
            reason: data.reason,
            description: data.description,
            jobId: data.jobId ?? null,
            targetUserId: data.targetUserId ?? null,
            status: 'OPEN',
          },
        });

        await tx.complaintHistory.create({
          data: {
            complaintId: created.id,
            fromStatus: 'NONE',
            toStatus: 'OPEN',
            actorId: req.user!.id,
            note: 'Complaint submitted',
            isInternal: false,
          },
        });

        return created;
      });

      return res.status(201).json({
        complaint: {
          id: complaint.id,
          category: complaint.category,
          reason: complaint.reason,
          description: complaint.description,
          status: complaint.status,
          createdAt: complaint.createdAt,
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/complaints/me', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await prisma.complaint.findMany({
      where: { reporterId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: {
        job: { select: { id: true, title: true } },
        history: {
          where: { isInternal: false },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            fromStatus: true,
            toStatus: true,
            note: true,
            createdAt: true,
          },
        },
      },
    });

    // Explicitly omit internalNotes from user-facing response
    return res.status(200).json({
      items: items.map((c) => ({
        id: c.id,
        category: c.category,
        reason: c.reason,
        description: c.description,
        status: c.status,
        resolutionNotes: c.resolutionNotes,
        job: c.job,
        history: c.history,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/reviews/:reviewId/report',
  requireAuth,
  validateBody(reportReviewSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const reviewId = String(req.params.reviewId);
      const existing = await prisma.review.findUnique({ where: { id: reviewId } });
      if (!existing) return res.status(404).json({ error: 'Review not found' });

      const { reason } = req.body as z.infer<typeof reportReviewSchema>;
      await prisma.review.update({
        where: { id: reviewId },
        data: { isReported: true, reportReason: reason },
      });

      return res.status(200).json({ message: 'Review reported for moderation' });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
