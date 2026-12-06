import { Router, Request, Response, NextFunction } from 'express';
import QRCode from 'qrcode';
import { z } from 'zod';
import { env } from '../config/env';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';
import {
  calculateProfileCompletion,
  computeWorkerBadges,
  recomputeWorkerKaamScore,
} from '../services/profileCompletion.service';
import { prisma } from '../utils/db';
import { parseJsonArray, sanitizeUser, sanitizeWorkerProfile } from '../utils/sanitize';
import {
  deleteUploadedImageByUrl,
  imageUploadMiddleware,
  privateDocUploadMiddleware,
  savePrivateVerificationDoc,
  saveValidatedImage,
} from '../utils/uploadSecurity';

const router = Router();

const updateWorkerSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  profession: z.string().trim().min(2).max(80).optional(),
  specializations: z.array(z.string().trim().min(1).max(80)).max(15).optional(),
  preferredCategories: z.array(z.string().trim().min(1).max(80)).max(15).optional(),
  previousExperience: z.string().trim().max(1500).optional(),
  certifications: z.string().trim().max(1000).optional(),
  experienceYears: z.coerce.number().int().min(0).max(60).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  district: z.string().trim().max(80).optional(),
  area: z.string().trim().max(100).optional(),
  state: z.string().trim().max(80).optional(),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
  serviceRadiusKm: z.coerce.number().int().min(1).max(200).optional(),
  bio: z.string().trim().max(1500).optional(),
  dailyRateMin: z.coerce.number().int().min(0).max(100000).nullable().optional(),
  dailyRateMax: z.coerce.number().int().min(0).max(100000).nullable().optional(),
  availabilityStatus: z.enum(['AVAILABLE', 'BUSY', 'UNAVAILABLE']).optional(),
  preferredWorkingHours: z.string().trim().max(100).optional(),
  preferredEmploymentType: z
    .enum(['DAILY_WAGE', 'CONTRACT', 'PROJECT_BASED', 'FULL_TIME'])
    .optional(),
  preferredLanguage: z.enum(['en', 'hi', 'te', 'ta', 'kn', 'mr', 'bn']).optional(),
  showPhonePublicly: z.boolean().optional(),
  showEmailPublicly: z.boolean().optional(),
  publicLocationLevel: z.enum(['CITY_ONLY', 'CITY_AREA']).optional(),
  isProfilePublic: z.boolean().optional(),
});

const addSkillSchema = z.object({
  skillId: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(80).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  yearsUsed: z.coerce.number().int().min(0).max(60).default(0),
}).refine((data) => Boolean(data.skillId || data.name), {
  message: 'Either skillId or skill name is required',
});

router.get(
  '/me',
  requireAuth,
  requireRole('WORKER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        include: {
          workerProfile: {
            include: {
              skills: { include: { skill: true } },
              portfolioProjects: { select: { id: true } },
            },
          },
        },
      });

      if (!user || !user.workerProfile) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      const completion = calculateProfileCompletion({
        fullName: user.fullName,
        profile: user.workerProfile,
        skillsCount: user.workerProfile.skills.length,
        projectsCount: user.workerProfile.portfolioProjects.length,
      });

      return res.status(200).json({
        user: sanitizeUser(user),
        workerProfile: {
          ...sanitizeWorkerProfile(user.workerProfile),
          skills: user.workerProfile.skills.map((ws) => ({
            id: ws.skill.id,
            name: ws.skill.name,
            category: ws.skill.category,
            yearsUsed: ws.yearsUsed,
          })),
        },
        profileCompletion: completion,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.put(
  '/me',
  requireAuth,
  requireRole('WORKER'),
  validateBody(updateWorkerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = req.body as z.infer<typeof updateWorkerSchema>;

      const updated = await prisma.$transaction(async (tx) => {
        const user = await tx.user.update({
          where: { id: req.user!.id },
          data: {
            ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
          },
        });

        const workerProfile = await tx.workerProfile.update({
          where: { userId: req.user!.id },
          data: {
            ...(data.profession !== undefined ? { profession: data.profession } : {}),
            ...(data.specializations !== undefined
              ? { specializations: JSON.stringify(data.specializations) }
              : {}),
            ...(data.preferredCategories !== undefined
              ? { preferredCategories: JSON.stringify(data.preferredCategories) }
              : {}),
            ...(data.previousExperience !== undefined
              ? { previousExperience: data.previousExperience }
              : {}),
            ...(data.certifications !== undefined ? { certifications: data.certifications } : {}),
            ...(data.experienceYears !== undefined ? { experienceYears: data.experienceYears } : {}),
            ...(data.city !== undefined ? { city: data.city } : {}),
            ...(data.district !== undefined ? { district: data.district } : {}),
            ...(data.area !== undefined ? { area: data.area } : {}),
            ...(data.state !== undefined ? { state: data.state } : {}),
            ...(data.latitude !== undefined ? { latitude: data.latitude } : {}),
            ...(data.longitude !== undefined ? { longitude: data.longitude } : {}),
            ...(data.serviceRadiusKm !== undefined ? { serviceRadiusKm: data.serviceRadiusKm } : {}),
            ...(data.bio !== undefined ? { bio: data.bio } : {}),
            ...(data.dailyRateMin !== undefined ? { dailyRateMin: data.dailyRateMin } : {}),
            ...(data.dailyRateMax !== undefined ? { dailyRateMax: data.dailyRateMax } : {}),
            ...(data.availabilityStatus !== undefined
              ? { availabilityStatus: data.availabilityStatus }
              : {}),
            ...(data.preferredWorkingHours !== undefined
              ? { preferredWorkingHours: data.preferredWorkingHours }
              : {}),
            ...(data.preferredEmploymentType !== undefined
              ? { preferredEmploymentType: data.preferredEmploymentType }
              : {}),
            ...(data.preferredLanguage !== undefined
              ? { preferredLanguage: data.preferredLanguage }
              : {}),
            ...(data.showPhonePublicly !== undefined
              ? { showPhonePublicly: data.showPhonePublicly }
              : {}),
            ...(data.showEmailPublicly !== undefined
              ? { showEmailPublicly: data.showEmailPublicly }
              : {}),
            ...(data.publicLocationLevel !== undefined
              ? { publicLocationLevel: data.publicLocationLevel }
              : {}),
            ...(data.isProfilePublic !== undefined
              ? { isProfilePublic: data.isProfilePublic }
              : {}),
          },
        });

        return { user, workerProfile };
      });

      await recomputeWorkerKaamScore(updated.workerProfile.id);

      const refreshed = await prisma.workerProfile.findUnique({
        where: { id: updated.workerProfile.id },
        include: {
          skills: { include: { skill: true } },
          portfolioProjects: { select: { id: true } },
        },
      });

      const completion = calculateProfileCompletion({
        fullName: updated.user.fullName,
        profile: refreshed!,
        skillsCount: refreshed!.skills.length,
        projectsCount: refreshed!.portfolioProjects.length,
      });

      return res.status(200).json({
        user: sanitizeUser(updated.user),
        workerProfile: sanitizeWorkerProfile(refreshed!),
        profileCompletion: completion,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/me/photo',
  requireAuth,
  requireRole('WORKER'),
  imageUploadMiddleware.single('photo'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'Profile photo file is required' });
      }

      const existing = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        select: { id: true, profilePhotoUrl: true },
      });
      if (!existing) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      const newPhotoUrl = saveValidatedImage(req.file);
      if (existing.profilePhotoUrl) {
        deleteUploadedImageByUrl(existing.profilePhotoUrl);
      }

      const updated = await prisma.workerProfile.update({
        where: { id: existing.id },
        data: { profilePhotoUrl: newPhotoUrl },
      });

      await recomputeWorkerKaamScore(existing.id);

      return res.status(200).json({
        profilePhotoUrl: updated.profilePhotoUrl,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  '/me/dashboard',
  requireAuth,
  requireRole('WORKER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        include: {
          workerProfile: {
            include: {
              skills: true,
              portfolioProjects: {
                orderBy: { updatedAt: 'desc' },
                take: 3,
                select: { id: true, title: true, category: true, updatedAt: true },
              },
              applications: {
                select: { id: true, status: true, updatedAt: true, job: { select: { id: true, title: true } } },
              },
              jobCompletions: {
                select: { id: true },
              },
              reviews: {
                where: { isHidden: false },
                select: { rating: true },
              },
            },
          },
        },
      });

      if (!user || !user.workerProfile) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      const wp = user.workerProfile;
      const [totalProjects, availableJobsCount] = await Promise.all([
        prisma.portfolioProject.count({ where: { workerProfileId: wp.id } }),
        prisma.job.count({ where: { status: 'OPEN' } }),
      ]);

      const completion = calculateProfileCompletion({
        fullName: user.fullName,
        profile: wp,
        skillsCount: wp.skills.length,
        projectsCount: totalProjects,
      });

      const reviewCount = wp.reviews.length;
      const averageRating =
        reviewCount > 0
          ? Number((wp.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
          : null;

      const recentActivity = wp.portfolioProjects.map((p) => ({
        type: 'PORTFOLIO_PROJECT',
        title: `Project: ${p.title} (${p.category})`,
        timestamp: p.updatedAt,
      }));

      const applicationsSubmitted = wp.applications.length;
      const pendingApplications = wp.applications.filter((a) => a.status === 'PENDING').length;
      const shortlistedApplications = wp.applications.filter((a) => a.status === 'SHORTLISTED').length;
      const acceptedApplications = wp.applications.filter((a) => a.status === 'ACCEPTED').length;
      const rejectedApplications = wp.applications.filter((a) => a.status === 'REJECTED').length;

      const badges = computeWorkerBadges({
        verificationStatus: wp.verificationStatus,
        projectsCount: totalProjects,
        completionPercentage: completion.percentage,
        averageRating,
        reviewCount,
        completedJobsCount: wp.jobCompletions.length,
      });

      return res.status(200).json({
        workerCode: wp.workerCode,
        fullName: user.fullName,
        profession: wp.profession,
        isProfilePublic: wp.isProfilePublic,
        availabilityStatus: wp.availabilityStatus,
        verificationStatus: wp.verificationStatus,
        kaamScore: wp.kaamScore,
        badges,
        profileCompletion: completion,
        stats: {
          totalPortfolioProjects: totalProjects,
          totalCompletedJobs: wp.jobCompletions.length,
          availableJobsCount,
          applicationsSubmitted,
          pendingApplications,
          shortlistedApplications,
          acceptedApplications,
          rejectedApplications,
          profileViews: wp.profileViews,
          averageRating,
          reviewCount,
        },
        recentApplicationUpdates: wp.applications
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
          .slice(0, 4)
          .map((a) => ({
            applicationId: a.id,
            jobId: a.job.id,
            jobTitle: a.job.title,
            status: a.status,
            updatedAt: a.updatedAt,
          })),
        recentActivity,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  '/me/skills',
  requireAuth,
  requireRole('WORKER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        include: {
          skills: {
            include: { skill: true },
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      if (!worker) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      return res.status(200).json({
        items: worker.skills.map((ws) => ({
          id: ws.skill.id,
          name: ws.skill.name,
          category: ws.skill.category,
          yearsUsed: ws.yearsUsed,
        })),
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/me/skills',
  requireAuth,
  requireRole('WORKER'),
  validateBody(addSkillSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        select: { id: true, profession: true },
      });
      if (!worker) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      const body = req.body as z.infer<typeof addSkillSchema>;
      let skill = null;

      if (body.skillId) {
        skill = await prisma.skill.findUnique({ where: { id: body.skillId } });
        if (!skill) {
          throw new AppError(404, 'Skill not found');
        }
      } else if (body.name) {
        const normalizedName = body.name.trim();
        skill = await prisma.skill.findUnique({ where: { name: normalizedName } });
        if (!skill) {
          skill = await prisma.skill.create({
            data: {
              name: normalizedName,
              category: body.category || worker.profession || 'General',
            },
          });
        }
      }

      if (!skill) {
        throw new AppError(400, 'Invalid skill input');
      }

      const existing = await prisma.workerSkill.findUnique({
        where: {
          workerProfileId_skillId: {
            workerProfileId: worker.id,
            skillId: skill.id,
          },
        },
      });

      if (existing) {
        return res.status(409).json({ error: 'This skill is already added to your profile' });
      }

      const workerSkill = await prisma.workerSkill.create({
        data: {
          workerProfileId: worker.id,
          skillId: skill.id,
          yearsUsed: body.yearsUsed,
        },
        include: { skill: true },
      });

      await recomputeWorkerKaamScore(worker.id);

      return res.status(201).json({
        skill: {
          id: workerSkill.skill.id,
          name: workerSkill.skill.name,
          category: workerSkill.skill.category,
          yearsUsed: workerSkill.yearsUsed,
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete(
  '/me/skills/:skillId',
  requireAuth,
  requireRole('WORKER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        select: { id: true },
      });
      if (!worker) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      const skillId = String(req.params.skillId);
      const existing = await prisma.workerSkill.findUnique({
        where: {
          workerProfileId_skillId: {
            workerProfileId: worker.id,
            skillId,
          },
        },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Skill not found on your profile' });
      }

      await prisma.workerSkill.delete({ where: { id: existing.id } });
      await recomputeWorkerKaamScore(worker.id);

      return res.status(200).json({ message: 'Skill removed successfully' });
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  '/me/qr',
  requireAuth,
  requireRole('WORKER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        select: { workerCode: true, profession: true, city: true },
      });

      if (!worker) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      const publicUrl = `${env.PUBLIC_APP_URL.replace(/\/$/, '')}/w/${worker.workerCode}`;
      const [qrDataUrl, qrSvg] = await Promise.all([
        QRCode.toDataURL(publicUrl, { width: 320, margin: 2 }),
        QRCode.toString(publicUrl, { type: 'svg', margin: 2 }),
      ]);

      return res.status(200).json({
        workerCode: worker.workerCode,
        publicUrl,
        qrDataUrl,
        qrSvg,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  '/me/applications',
  requireAuth,
  requireRole('WORKER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        select: { id: true },
      });
      if (!worker) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      const items = await prisma.jobApplication.findMany({
        where: { workerProfileId: worker.id },
        orderBy: { updatedAt: 'desc' },
        include: {
          job: {
            select: {
              id: true,
              title: true,
              tradeCategory: true,
              city: true,
              area: true,
              status: true,
              workStatus: true,
              completionRequestedBy: true,
              budgetMin: true,
              budgetMax: true,
              budgetType: true,
              customer: { select: { fullName: true } },
            },
          },
        },
      });

      return res.status(200).json({
        items: items.map((a) => ({
          id: a.id,
          status: a.status,
          coverNote: a.coverNote,
          proposedRate: a.proposedRate,
          matchScore: a.matchScore,
          createdAt: a.createdAt,
          updatedAt: a.updatedAt,
          job: a.job,
        })),
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/:workerCode/reviews', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workerCode = String(req.params.workerCode).trim();
    const worker = await prisma.workerProfile.findUnique({
      where: { workerCode },
      select: { id: true, isProfilePublic: true },
    });
    if (!worker || !worker.isProfilePublic) {
      return res.status(404).json({ error: 'Worker not found' });
    }

    const reviews = await prisma.review.findMany({
      where: { workerProfileId: worker.id, isHidden: false },
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { fullName: true } },
        job: { select: { id: true, title: true } },
      },
    });

    return res.status(200).json({
      items: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        customerName: r.customer.fullName,
        jobTitle: r.job.title,
        isCustomerConfirmed: r.isCustomerConfirmed,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.get(
  '/me/verifications',
  requireAuth,
  requireRole('WORKER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        select: { id: true, verificationStatus: true },
      });
      if (!worker) return res.status(404).json({ error: 'Worker profile not found' });

      const items = await prisma.verificationRequest.findMany({
        where: { workerProfileId: worker.id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          documentType: true,
          notes: true,
          checkedItems: true,
          status: true,
          reviewNotes: true,
          createdAt: true,
          reviewedAt: true,
          history: {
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

      return res.status(200).json({
        verificationStatus: worker.verificationStatus,
        items,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/me/verifications',
  requireAuth,
  requireRole('WORKER'),
  privateDocUploadMiddleware.single('document'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        select: { id: true, verificationStatus: true },
      });
      if (!worker) return res.status(404).json({ error: 'Worker profile not found' });

      const documentType =
        typeof req.body.documentType === 'string' ? req.body.documentType.trim() : '';
      const notes = typeof req.body.notes === 'string' ? req.body.notes.trim().slice(0, 500) : '';

      if (documentType.length < 2) {
        return res.status(400).json({ error: 'Document type is required' });
      }

      const storedFilename = req.file ? savePrivateVerificationDoc(req.file) : null;

      const created = await prisma.$transaction(async (tx) => {
        const vr = await tx.verificationRequest.create({
          data: {
            workerProfileId: worker.id,
            documentType,
            documentUrl: storedFilename,
            notes,
            status: 'PENDING',
          },
        });

        await tx.verificationHistory.create({
          data: {
            verificationRequestId: vr.id,
            fromStatus: 'NOT_SUBMITTED',
            toStatus: 'PENDING',
            actorId: req.user!.id,
            note: `Submitted ${documentType} for platform review`,
          },
        });

        // Never auto-verify on upload; always set PENDING
        await tx.workerProfile.update({
          where: { id: worker.id },
          data: { verificationStatus: 'PENDING' },
        });

        return vr;
      });

      return res.status(201).json({
        verificationRequest: {
          id: created.id,
          documentType: created.documentType,
          notes: created.notes,
          status: created.status,
          createdAt: created.createdAt,
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  '/me/enquiries',
  requireAuth,
  requireRole('WORKER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        select: { id: true },
      });
      if (!worker) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      const items = await prisma.enquiry.findMany({
        where: { workerProfileId: worker.id },
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: {
              fullName: true,
              customerProfile: { select: { customerType: true, city: true, area: true } },
            },
          },
        },
      });

      return res.status(200).json({ items });
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  '/me/earnings',
  requireAuth,
  requireRole('WORKER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        select: { id: true },
      });
      if (!worker) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }

      const assignments = await prisma.jobAssignment.findMany({
        where: {
          workerProfileId: worker.id,
          OR: [{ status: 'COMPLETED' }, { job: { workStatus: 'COMPLETED' } }],
        },
        orderBy: { updatedAt: 'desc' },
        include: {
          job: {
            select: {
              id: true,
              title: true,
              city: true,
              budgetMin: true,
              budgetMax: true,
              budgetType: true,
            },
          },
        },
      });

      const now = new Date();
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

      let totalEarnings = 0;
      let thisMonthEarnings = 0;
      let lastMonthEarnings = 0;

      const entries = assignments.map((a) => {
        const amount = a.agreedRate ?? a.job.budgetMax ?? a.job.budgetMin ?? 0;
        totalEarnings += amount;
        if (a.updatedAt >= thisMonthStart) {
          thisMonthEarnings += amount;
        } else if (a.updatedAt >= lastMonthStart && a.updatedAt < thisMonthStart) {
          lastMonthEarnings += amount;
        }
        return {
          assignmentId: a.id,
          jobId: a.job.id,
          jobTitle: a.job.title,
          city: a.job.city,
          budgetType: a.job.budgetType,
          amount,
          completedAt: a.updatedAt,
        };
      });

      const monthlyChangePercent =
        lastMonthEarnings > 0
          ? Math.round(((thisMonthEarnings - lastMonthEarnings) / lastMonthEarnings) * 100)
          : thisMonthEarnings > 0
            ? 100
            : 0;

      return res.status(200).json({
        totalEarnings,
        thisMonthEarnings,
        lastMonthEarnings,
        monthlyChangePercent,
        completedJobsCount: entries.length,
        entries,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  '/:workerCode/public',
  optionalAuth,
  async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workerCode = String(req.params.workerCode).trim();
    const worker = await prisma.workerProfile.findUnique({
      where: { workerCode },
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
            phone: true,
            isActive: true,
            isSample: true,
          },
        },
        skills: {
          include: { skill: true },
        },
        portfolioProjects: {
          where: { isHidden: false },
          include: { media: { orderBy: { createdAt: 'asc' } } },
          orderBy: { createdAt: 'desc' },
        },
        reviews: {
          where: { isHidden: false },
          orderBy: { createdAt: 'desc' },
          include: {
            customer: { select: { fullName: true } },
          },
        },
        jobCompletions: { select: { id: true } },
      },
    });

    if (!worker || !worker.user.isActive) {
      return res.status(404).json({ error: 'Worker profile not found' });
    }

    if (!worker.isProfilePublic) {
      return res.status(403).json({ error: 'This worker profile is currently set to private' });
    }

    await prisma.workerProfile.update({
      where: { id: worker.id },
      data: { profileViews: { increment: 1 } },
    });

    if (req.user?.role === 'CUSTOMER') {
      await prisma.recentlyViewedWorker.upsert({
        where: {
          customerId_workerProfileId: {
            customerId: req.user.id,
            workerProfileId: worker.id,
          },
        },
        update: { viewedAt: new Date() },
        create: {
          customerId: req.user.id,
          workerProfileId: worker.id,
        },
      });
    }

    const reviewCount = worker.reviews.length;
    const averageRating =
      reviewCount > 0
        ? Number((worker.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
        : null;

    const completion = calculateProfileCompletion({
      fullName: worker.user.fullName,
      profile: worker,
      skillsCount: worker.skills.length,
      projectsCount: worker.portfolioProjects.length,
    });
    const badges = computeWorkerBadges({
      verificationStatus: worker.verificationStatus,
      projectsCount: worker.portfolioProjects.length,
      completionPercentage: completion.percentage,
      averageRating,
      reviewCount,
      completedJobsCount: worker.jobCompletions.length,
    });

    return res.status(200).json({
      workerCode: worker.workerCode,
      fullName: worker.user.fullName,
      isSample: worker.user.isSample,
      profession: worker.profession,
      profilePhotoUrl: worker.profilePhotoUrl,
      specializations: parseJsonArray(worker.specializations),
      experienceYears: worker.experienceYears,
      previousExperience: worker.previousExperience,
      certifications: worker.certifications,
      bio: worker.bio,
      location: {
        city: worker.city,
        area: worker.publicLocationLevel === 'CITY_AREA' ? worker.area : null,
        district: worker.publicLocationLevel === 'CITY_AREA' ? worker.district : null,
        state: worker.state,
        serviceRadiusKm: worker.serviceRadiusKm,
        visibilityLevel: worker.publicLocationLevel,
      },
      availability: {
        status: worker.availabilityStatus,
        preferredWorkingHours: worker.preferredWorkingHours,
        preferredEmploymentType: worker.preferredEmploymentType,
      },
      contact: {
        phone: worker.showPhonePublicly ? worker.user.phone : null,
        email: worker.showEmailPublicly ? worker.user.email : null,
        showPhonePublicly: worker.showPhonePublicly,
        showEmailPublicly: worker.showEmailPublicly,
      },
      verification: {
        status: worker.verificationStatus,
        provenanceNote:
          worker.verificationStatus === 'VERIFIED'
            ? 'Platform-reviewed verification'
            : 'Self-reported profile (not yet platform-verified)',
      },
      kaamScore: worker.kaamScore,
      badges,
      completedJobsCount: worker.jobCompletions.length,
      averageRating,
      reviewCount,
      skills: worker.skills.map((ws) => ({
        id: ws.skill.id,
        name: ws.skill.name,
        category: ws.skill.category,
        yearsUsed: ws.yearsUsed,
      })),
      portfolioProjects: worker.portfolioProjects.map((p) => ({
        id: p.id,
        title: p.title,
        category: p.category,
        description: p.description,
        skillsDemonstrated: parseJsonArray(p.skillsDemonstrated),
        location: p.location,
        completionDate: p.completionDate,
        duration: p.duration,
        provenance: p.provenance,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        media: p.media,
      })),
      reviews: worker.reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        customerName: r.customer.fullName,
        isCustomerConfirmed: r.isCustomerConfirmed,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
