import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { evaluateWorkerMatch } from '../services/matching.service';
import { prisma } from '../utils/db';
import { parseJsonArray, sanitizeCustomerProfile, sanitizeUser } from '../utils/sanitize';
import {
  deleteUploadedImageByUrl,
  imageUploadMiddleware,
  saveValidatedImage,
} from '../utils/uploadSecurity';

const router = Router();

router.use(requireAuth, requireRole('CUSTOMER'));

const updateCustomerSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  customerType: z.enum(['INDIVIDUAL', 'CONTRACTOR', 'BUSINESS']).optional(),
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  area: z.string().trim().max(100).optional(),
  preferredLanguage: z.enum(['en', 'hi', 'te', 'ta', 'kn', 'mr', 'bn']).optional(),
  contactPreference: z.enum(['PLATFORM_ENQUIRY', 'PHONE', 'EMAIL']).optional(),
});

const shortlistSchema = z.object({
  workerCode: z.string().trim().min(1, 'Worker code is required'),
  notes: z.string().trim().max(300).default(''),
});

router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: { customerProfile: true },
    });

    if (!user || !user.customerProfile) {
      return res.status(404).json({ error: 'Customer profile not found' });
    }

    return res.status(200).json({
      user: sanitizeUser(user),
      customerProfile: sanitizeCustomerProfile(user.customerProfile),
    });
  } catch (err) {
    return next(err);
  }
});

router.put(
  '/me',
  validateBody(updateCustomerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = req.body as z.infer<typeof updateCustomerSchema>;

      const updated = await prisma.$transaction(async (tx) => {
        const user = await tx.user.update({
          where: { id: req.user!.id },
          data: {
            ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
          },
        });

        const customerProfile = await tx.customerProfile.update({
          where: { userId: req.user!.id },
          data: {
            ...(data.customerType !== undefined ? { customerType: data.customerType } : {}),
            ...(data.state !== undefined ? { state: data.state } : {}),
            ...(data.district !== undefined ? { district: data.district } : {}),
            ...(data.city !== undefined ? { city: data.city } : {}),
            ...(data.area !== undefined ? { area: data.area } : {}),
            ...(data.preferredLanguage !== undefined
              ? { preferredLanguage: data.preferredLanguage }
              : {}),
            ...(data.contactPreference !== undefined
              ? { contactPreference: data.contactPreference }
              : {}),
          },
        });

        return { user, customerProfile };
      });

      return res.status(200).json({
        user: sanitizeUser(updated.user),
        customerProfile: sanitizeCustomerProfile(updated.customerProfile),
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/me/photo',
  imageUploadMiddleware.single('photo'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'Profile photo file is required' });
      }

      const existing = await prisma.customerProfile.findUnique({
        where: { userId: req.user!.id },
        select: { id: true, profilePhotoUrl: true },
      });
      if (!existing) {
        return res.status(404).json({ error: 'Customer profile not found' });
      }

      const newPhotoUrl = saveValidatedImage(req.file);
      if (existing.profilePhotoUrl) {
        deleteUploadedImageByUrl(existing.profilePhotoUrl);
      }

      const updated = await prisma.customerProfile.update({
        where: { id: existing.id },
        data: { profilePhotoUrl: newPhotoUrl },
      });

      return res.status(200).json({ profilePhotoUrl: updated.profilePhotoUrl });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/me/dashboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const customerId = req.user!.id;
    const customerProfile = await prisma.customerProfile.findUnique({
      where: { userId: customerId },
    });

    const [
      totalJobsPosted,
      activeJobs,
      draftJobs,
      jobsInProgress,
      completedJobs,
      receivedApplications,
      shortlistedCount,
      selectedWorkers,
      recentlyViewed,
      recentEnquiries,
      candidateWorkers,
    ] = await Promise.all([
      prisma.job.count({ where: { customerId } }),
      prisma.job.count({ where: { customerId, status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      prisma.job.count({ where: { customerId, status: 'DRAFT' } }),
      prisma.job.count({ where: { customerId, workStatus: { in: ['IN_PROGRESS', 'COMPLETION_REQUESTED'] } } }),
      prisma.job.count({ where: { customerId, workStatus: 'COMPLETED' } }),
      prisma.jobApplication.count({ where: { job: { customerId } } }),
      prisma.customerShortlist.count({ where: { customerId } }),
      prisma.jobAssignment.count({ where: { customerId, status: 'ACTIVE' } }),
      prisma.recentlyViewedWorker.findMany({
        where: { customerId },
        orderBy: { viewedAt: 'desc' },
        take: 4,
        include: {
          workerProfile: {
            include: {
              user: { select: { fullName: true, isSample: true } },
            },
          },
        },
      }),
      prisma.enquiry.findMany({
        where: { customerId },
        orderBy: { createdAt: 'desc' },
        take: 4,
        include: {
          workerProfile: {
            include: { user: { select: { fullName: true } } },
          },
        },
      }),
      prisma.workerProfile.findMany({
        where: { isProfilePublic: true, user: { isActive: true } },
        take: 12,
        include: {
          user: { select: { fullName: true, isSample: true } },
          skills: { include: { skill: true } },
          portfolioProjects: { select: { id: true } },
          reviews: { select: { rating: true } },
        },
      }),
    ]);

    const recommendedWorkers = candidateWorkers
      .map((w) => {
        const reviewCount = w.reviews.length;
        const averageRating =
          reviewCount > 0
            ? Number((w.reviews.reduce((s, r) => s + r.rating, 0) / reviewCount).toFixed(1))
            : null;
        const match = evaluateWorkerMatch(
          {
            profession: w.profession,
            skills: w.skills.map((s) => s.skill.name),
            specializations: parseJsonArray(w.specializations),
            city: w.city,
            area: w.area,
            state: w.state,
            experienceYears: w.experienceYears,
            availabilityStatus: w.availabilityStatus,
            verificationStatus: w.verificationStatus,
            averageRating,
            reviewCount,
          },
          {
            city: customerProfile?.city,
            area: customerProfile?.area,
            state: customerProfile?.state,
          }
        );

        return {
          workerCode: w.workerCode,
          fullName: w.user.fullName,
          isSample: w.user.isSample,
          profession: w.profession,
          city: w.city,
          area: w.publicLocationLevel === 'CITY_AREA' ? w.area : null,
          experienceYears: w.experienceYears,
          availabilityStatus: w.availabilityStatus,
          verificationStatus: w.verificationStatus,
          portfolioCount: w.portfolioProjects.length,
          averageRating,
          reviewCount,
          match,
        };
      })
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 4);

    return res.status(200).json({
      fullName: req.user!.fullName,
      customerCity: customerProfile?.city ?? '',
      stats: {
        totalJobsPosted,
        activeJobs,
        draftJobs,
        jobsInProgress,
        completedJobs,
        receivedApplications,
        shortlistedWorkers: shortlistedCount,
        selectedWorkers,
      },
      recentlyViewedWorkers: recentlyViewed.map((rv) => ({
        workerCode: rv.workerProfile.workerCode,
        fullName: rv.workerProfile.user.fullName,
        profession: rv.workerProfile.profession,
        city: rv.workerProfile.city,
        viewedAt: rv.viewedAt,
      })),
      recommendedWorkers,
      recentActivities: recentEnquiries.map((e) => ({
        type: 'ENQUIRY',
        title: `Enquiry to ${e.workerProfile.user.fullName}: ${e.subject}`,
        status: e.status,
        timestamp: e.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/me/shortlist', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await prisma.customerShortlist.findMany({
      where: { customerId: req.user!.id },
      orderBy: { createdAt: 'desc' },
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
      items: items.map((item) => {
        const w = item.workerProfile;
        const reviewCount = w.reviews.length;
        const averageRating =
          reviewCount > 0
            ? Number((w.reviews.reduce((s, r) => s + r.rating, 0) / reviewCount).toFixed(1))
            : null;
        return {
          id: item.id,
          notes: item.notes,
          createdAt: item.createdAt,
          worker: {
            workerCode: w.workerCode,
            fullName: w.user.fullName,
            isSample: w.user.isSample,
            profession: w.profession,
            profilePhotoUrl: w.profilePhotoUrl,
            experienceYears: w.experienceYears,
            city: w.city,
            area: w.publicLocationLevel === 'CITY_AREA' ? w.area : null,
            availabilityStatus: w.availabilityStatus,
            verificationStatus: w.verificationStatus,
            portfolioCount: w.portfolioProjects.length,
            averageRating,
            reviewCount,
            skills: w.skills.map((ws) => ws.skill.name),
          },
        };
      }),
    });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/me/shortlist',
  validateBody(shortlistSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { workerCode, notes } = req.body as z.infer<typeof shortlistSchema>;
      const worker = await prisma.workerProfile.findUnique({
        where: { workerCode },
        select: { id: true, isProfilePublic: true },
      });

      if (!worker || !worker.isProfilePublic) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      const existing = await prisma.customerShortlist.findUnique({
        where: {
          customerId_workerProfileId: {
            customerId: req.user!.id,
            workerProfileId: worker.id,
          },
        },
      });

      if (existing) {
        return res.status(409).json({ error: 'Worker is already in your shortlist' });
      }

      const created = await prisma.customerShortlist.create({
        data: {
          customerId: req.user!.id,
          workerProfileId: worker.id,
          notes,
        },
      });

      return res.status(201).json({ shortlist: created });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete('/me/shortlist/:workerCode', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workerCode = String(req.params.workerCode).trim();
    const worker = await prisma.workerProfile.findUnique({
      where: { workerCode },
      select: { id: true },
    });

    if (!worker) {
      return res.status(404).json({ error: 'Worker not found' });
    }

    const existing = await prisma.customerShortlist.findUnique({
      where: {
        customerId_workerProfileId: {
          customerId: req.user!.id,
          workerProfileId: worker.id,
        },
      },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Worker is not in your shortlist' });
    }

    await prisma.customerShortlist.delete({ where: { id: existing.id } });
    return res.status(200).json({ message: 'Removed from shortlist' });
  } catch (err) {
    return next(err);
  }
});

router.get('/me/jobs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const jobs = await prisma.job.findMany({
      where: { customerId: req.user!.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        requiredSkills: { include: { skill: true } },
        _count: { select: { applications: true, assignments: true } },
      },
    });

    return res.status(200).json({
      items: jobs.map((j) => ({
        ...j,
        requiredSkills: j.requiredSkills.map((rs) => rs.skill),
        applicationCount: j._count.applications,
        assignmentCount: j._count.assignments,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/me/hirings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await prisma.jobAssignment.findMany({
      where: { customerId: req.user!.id },
      orderBy: { assignedAt: 'desc' },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            tradeCategory: true,
            city: true,
            status: true,
            workStatus: true,
            completionRequestedBy: true,
          },
        },
        workerProfile: {
          include: { user: { select: { fullName: true } } },
        },
      },
    });

    return res.status(200).json({
      items: items.map((a) => ({
        id: a.id,
        status: a.status,
        agreedRate: a.agreedRate,
        assignedAt: a.assignedAt,
        job: a.job,
        worker: {
          workerCode: a.workerProfile.workerCode,
          fullName: a.workerProfile.user.fullName,
          profession: a.workerProfile.profession,
          city: a.workerProfile.city,
        },
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/me/enquiries', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await prisma.enquiry.findMany({
      where: { customerId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: {
        workerProfile: {
          include: { user: { select: { fullName: true } } },
        },
      },
    });

    return res.status(200).json({
      items: items.map((e) => ({
        id: e.id,
        subject: e.subject,
        message: e.message,
        workLocation: e.workLocation,
        preferredDate: e.preferredDate,
        status: e.status,
        createdAt: e.createdAt,
        worker: {
          workerCode: e.workerProfile.workerCode,
          fullName: e.workerProfile.user.fullName,
          profession: e.workerProfile.profession,
          city: e.workerProfile.city,
        },
      })),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
