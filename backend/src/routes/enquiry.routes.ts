import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { prisma } from '../utils/db';

const router = Router();

const createEnquirySchema = z.object({
  workerCode: z.string().trim().min(1, 'Worker code is required'),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(120),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(1500),
  workLocation: z.string().trim().max(120).default(''),
  preferredDate: z.string().trim().max(40).default(''),
  contactConsent: z.boolean().refine((v) => v === true, {
    message: 'Contact consent is required to send an enquiry',
  }),
});

const updateEnquiryStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'DECLINED', 'COMPLETED']),
});

router.post(
  '/',
  requireAuth,
  requireRole('CUSTOMER'),
  validateBody(createEnquirySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = req.body as z.infer<typeof createEnquirySchema>;

      const worker = await prisma.workerProfile.findUnique({
        where: { workerCode: data.workerCode },
        include: { user: { select: { id: true, fullName: true, isActive: true } } },
      });

      if (!worker || !worker.user.isActive || !worker.isProfilePublic) {
        return res.status(404).json({ error: 'Worker profile not found or unavailable' });
      }

      const enquiry = await prisma.$transaction(async (tx) => {
        const created = await tx.enquiry.create({
          data: {
            customerId: req.user!.id,
            workerProfileId: worker.id,
            subject: data.subject,
            message: data.message,
            workLocation: data.workLocation,
            preferredDate: data.preferredDate,
            contactConsent: data.contactConsent,
            status: 'PENDING',
          },
        });

        await tx.notification.create({
          data: {
            userId: worker.user.id,
            title: 'New Work Enquiry',
            message: `${req.user!.fullName} sent an enquiry: ${data.subject}`,
            type: 'JOB_UPDATE',
          },
        });

        return created;
      });

      return res.status(201).json({ enquiry });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:id/status',
  requireAuth,
  requireRole('WORKER'),
  validateBody(updateEnquiryStatusSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        select: { id: true },
      });
      if (!worker) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      const enquiryId = String(req.params.id);
      const existing = await prisma.enquiry.findUnique({ where: { id: enquiryId } });
      if (!existing) {
        return res.status(404).json({ error: 'Enquiry not found' });
      }
      if (existing.workerProfileId !== worker.id) {
        return res.status(403).json({ error: 'Forbidden: you do not own this enquiry' });
      }

      const { status } = req.body as z.infer<typeof updateEnquiryStatusSchema>;
      const updated = await prisma.enquiry.update({
        where: { id: enquiryId },
        data: { status },
      });

      return res.status(200).json({ enquiry: updated });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
