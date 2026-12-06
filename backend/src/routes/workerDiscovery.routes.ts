import { Router, Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { validateBody } from '../middleware/validate';
import { evaluateWorkerMatch } from '../services/matching.service';
import { prisma } from '../utils/db';
import { distanceKm } from '../utils/location';
import { parseJsonArray } from '../utils/sanitize';

const router = Router();

const compareSchema = z.object({
  workerCodes: z.array(z.string().trim().min(1)).min(1).max(3),
});

function formatPublicWorkerSummary(w: {
  workerCode: string;
  profession: string;
  profilePhotoUrl: string | null;
  specializations: string;
  experienceYears: number;
  city: string;
  district: string;
  area: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
  serviceRadiusKm: number;
  bio: string;
  availabilityStatus: string;
  preferredEmploymentType: string;
  publicLocationLevel: string;
  verificationStatus: string;
  kaamScore: number;
  updatedAt: Date;
  user: { fullName: string; isSample: boolean };
  skills: Array<{ skill: { id: string; name: string; category: string }; yearsUsed: number }>;
  portfolioProjects: Array<{ id: string }>;
  reviews: Array<{ rating: number }>;
  jobCompletions: Array<{ id: string }>;
}) {
  const reviewCount = w.reviews.length;
  const averageRating =
    reviewCount > 0
      ? Number((w.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
      : null;

  return {
    workerCode: w.workerCode,
    fullName: w.user.fullName,
    isSample: w.user.isSample,
    profession: w.profession,
    profilePhotoUrl: w.profilePhotoUrl,
    specializations: parseJsonArray(w.specializations),
    experienceYears: w.experienceYears,
    bio: w.bio,
    location: {
      city: w.city,
      area: w.publicLocationLevel === 'CITY_AREA' ? w.area : null,
      district: w.publicLocationLevel === 'CITY_AREA' ? w.district : null,
      state: w.state,
      serviceRadiusKm: w.serviceRadiusKm,
      visibilityLevel: w.publicLocationLevel,
    },
    availabilityStatus: w.availabilityStatus,
    preferredEmploymentType: w.preferredEmploymentType,
    verificationStatus: w.verificationStatus,
    kaamScore: w.kaamScore,
    portfolioCount: w.portfolioProjects.length,
    completedJobsCount: w.jobCompletions.length,
    averageRating,
    reviewCount,
    skills: w.skills.map((ws) => ({
      id: ws.skill.id,
      name: ws.skill.name,
      category: ws.skill.category,
      yearsUsed: ws.yearsUsed,
    })),
    updatedAt: w.updatedAt,
  };
}

async function handleWorkerSearch(req: Request, res: Response, next: NextFunction) {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const profession = typeof req.query.profession === 'string' ? req.query.profession.trim() : '';
    const skillsParam = typeof req.query.skills === 'string' ? req.query.skills.trim() : '';
    const requestedSkills = skillsParam
      ? skillsParam.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    const area = typeof req.query.area === 'string' ? req.query.area.trim() : '';

    const minExperience = req.query.minExperience ? Number(req.query.minExperience) : undefined;
    const maxExperience = req.query.maxExperience ? Number(req.query.maxExperience) : undefined;
    const availability =
      typeof req.query.availability === 'string' ? req.query.availability.trim().toUpperCase() : '';
    const employmentType =
      typeof req.query.employmentType === 'string'
        ? req.query.employmentType.trim().toUpperCase()
        : '';
    const verifiedOnly = req.query.verifiedOnly === 'true';
    const hasPortfolio = req.query.hasPortfolio === 'true';
    const minRating = req.query.minRating ? Number(req.query.minRating) : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'best_match';
    const userLat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
    const userLng = req.query.lng !== undefined ? Number(req.query.lng) : undefined;
    const hasUserCoords =
      userLat !== undefined && userLng !== undefined && Number.isFinite(userLat) && Number.isFinite(userLng);

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

    const where: Prisma.WorkerProfileWhereInput = {
      isProfilePublic: true,
      user: { isActive: true },
      ...(profession ? { profession: { contains: profession } } : {}),
      ...(state ? { state: { contains: state } } : {}),
      ...(district ? { district: { contains: district } } : {}),
      ...(city ? { city: { contains: city } } : {}),
      ...(area ? { area: { contains: area } } : {}),
      ...(availability && ['AVAILABLE', 'BUSY', 'UNAVAILABLE'].includes(availability)
        ? { availabilityStatus: availability }
        : {}),
      ...(employmentType ? { preferredEmploymentType: employmentType } : {}),
      ...(verifiedOnly ? { verificationStatus: 'VERIFIED' } : {}),
      ...(hasPortfolio ? { portfolioProjects: { some: {} } } : {}),
      ...(minExperience !== undefined && !Number.isNaN(minExperience)
        ? { experienceYears: { gte: minExperience } }
        : {}),
      ...(maxExperience !== undefined && !Number.isNaN(maxExperience)
        ? {
            experienceYears: {
              ...(minExperience !== undefined && !Number.isNaN(minExperience)
                ? { gte: minExperience }
                : {}),
              lte: maxExperience,
            },
          }
        : {}),
      ...(q
        ? {
            OR: [
              { profession: { contains: q } },
              { bio: { contains: q } },
              { specializations: { contains: q } },
              { city: { contains: q } },
              { area: { contains: q } },
              { user: { fullName: { contains: q } } },
              { skills: { some: { skill: { name: { contains: q } } } } },
            ],
          }
        : {}),
    };

    const workers = await prisma.workerProfile.findMany({
      where,
      take: 200,
      include: {
        user: { select: { fullName: true, isSample: true } },
        skills: { include: { skill: true } },
        portfolioProjects: { where: { isHidden: false }, select: { id: true } },
        reviews: { where: { isHidden: false }, select: { rating: true } },
        jobCompletions: { select: { id: true } },
      },
    });

    // Multi-skill & minRating filtering + explainable match computation
    const enriched = workers
      .filter((w) => {
        if (requestedSkills.length > 0) {
          const workerTerms = [
            ...w.skills.map((s) => s.skill.name.toLowerCase()),
            ...parseJsonArray(w.specializations).map((s) => s.toLowerCase()),
          ];
          const matchesAll = requestedSkills.every((reqSkill) =>
            workerTerms.some((wt) => wt.includes(reqSkill.toLowerCase()))
          );
          if (!matchesAll) return false;
        }
        if (minRating !== undefined && !Number.isNaN(minRating) && minRating > 0) {
          if (w.reviews.length === 0) return false;
          const avg = w.reviews.reduce((sum, r) => sum + r.rating, 0) / w.reviews.length;
          if (avg < minRating) return false;
        }
        return true;
      })
      .map((w) => {
        const summary = formatPublicWorkerSummary(w);
        const match = evaluateWorkerMatch(
          {
            profession: w.profession,
            skills: w.skills.map((s) => s.skill.name),
            specializations: summary.specializations,
            city: w.city,
            area: w.area,
            state: w.state,
            experienceYears: w.experienceYears,
            availabilityStatus: w.availabilityStatus,
            verificationStatus: w.verificationStatus,
            averageRating: summary.averageRating,
            reviewCount: summary.reviewCount,
            portfolioCount: w.portfolioProjects.length,
          },
          {
            profession: profession || q || undefined,
            requiredSkills: requestedSkills.length > 0 ? requestedSkills : q ? [q] : undefined,
            city: city || undefined,
            area: area || undefined,
            state: state || undefined,
            minExperienceYears: minExperience,
            availability: availability || undefined,
          }
        );

        const dist =
          hasUserCoords && w.latitude !== null && w.longitude !== null
            ? distanceKm({ lat: userLat!, lng: userLng! }, { lat: w.latitude, lng: w.longitude })
            : null;

        return { ...summary, distanceKm: dist, match };
      });

    enriched.sort((a, b) => {
      if (sort === 'nearest' && hasUserCoords) {
        const dA = a.distanceKm ?? Number.POSITIVE_INFINITY;
        const dB = b.distanceKm ?? Number.POSITIVE_INFINITY;
        if (dA !== dB) return dA - dB;
      }
      if (sort === 'experience') return b.experienceYears - a.experienceYears;
      if (sort === 'rating') return (b.averageRating ?? -1) - (a.averageRating ?? -1);
      if (sort === 'recent') return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      // Default: best_match
      return b.match.score - a.match.score || b.experienceYears - a.experienceYears;
    });

    const total = enriched.length;
    const start = (page - 1) * limit;
    const items = enriched.slice(start, start + limit);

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
}

router.get('/', handleWorkerSearch);
router.get('/search', handleWorkerSearch);

router.post(
  '/compare',
  validateBody(compareSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { workerCodes } = req.body as z.infer<typeof compareSchema>;
      const uniqueCodes = Array.from(new Set(workerCodes));

      const workers = await prisma.workerProfile.findMany({
        where: {
          workerCode: { in: uniqueCodes },
          isProfilePublic: true,
          user: { isActive: true },
        },
        include: {
          user: { select: { fullName: true, isSample: true } },
          skills: { include: { skill: true } },
          portfolioProjects: { where: { isHidden: false }, select: { id: true } },
          reviews: { where: { isHidden: false }, select: { rating: true } },
          jobCompletions: { select: { id: true } },
        },
      });

      return res.status(200).json({
        items: workers.map(formatPublicWorkerSummary),
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/:workerCode/portfolio', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workerCode = String(req.params.workerCode).trim();
    const worker = await prisma.workerProfile.findUnique({
      where: { workerCode },
      include: {
        user: { select: { fullName: true, isActive: true } },
        portfolioProjects: {
          where: { isHidden: false },
          include: { media: { orderBy: { createdAt: 'asc' } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!worker || !worker.user.isActive) {
      return res.status(404).json({ error: 'Worker not found' });
    }
    if (!worker.isProfilePublic) {
      return res.status(403).json({ error: 'This worker profile is private' });
    }

    return res.status(200).json({
      workerCode: worker.workerCode,
      fullName: worker.user.fullName,
      profession: worker.profession,
      items: worker.portfolioProjects.map((p) => ({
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
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
