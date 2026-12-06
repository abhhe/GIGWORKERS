import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate';
import { evaluateWorkerMatch, MATCHING_WEIGHTS } from '../services/matching.service';
import { prisma } from '../utils/db';
import { parseJsonArray } from '../utils/sanitize';

const router = Router();

const matchRequestSchema = z.object({
  profession: z.string().trim().optional(),
  requiredSkills: z.array(z.string().trim().min(1)).optional(),
  city: z.string().trim().optional(),
  area: z.string().trim().optional(),
  state: z.string().trim().optional(),
  minExperienceYears: z.coerce.number().int().min(0).optional(),
  availability: z.enum(['AVAILABLE', 'BUSY', 'UNAVAILABLE']).optional(),
  limit: z.coerce.number().int().min(1).max(30).default(10),
});

router.post(
  '/workers',
  validateBody(matchRequestSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as z.infer<typeof matchRequestSchema>;

      const workers = await prisma.workerProfile.findMany({
        where: {
          isProfilePublic: true,
          user: { isActive: true },
        },
        include: {
          user: { select: { fullName: true, isSample: true } },
          skills: { include: { skill: true } },
          portfolioProjects: { where: { isHidden: false }, select: { id: true } },
          reviews: { where: { isHidden: false }, select: { rating: true } },
        },
      });

      const ranked = workers
        .map((w) => {
          const reviewCount = w.reviews.length;
          const averageRating =
            reviewCount > 0
              ? Number((w.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
              : null;
          const specializations = parseJsonArray(w.specializations);

          const match = evaluateWorkerMatch(
            {
              profession: w.profession,
              skills: w.skills.map((s) => s.skill.name),
              specializations,
              city: w.city,
              area: w.area,
              state: w.state,
              experienceYears: w.experienceYears,
              availabilityStatus: w.availabilityStatus,
              verificationStatus: w.verificationStatus,
              averageRating,
              reviewCount,
              portfolioCount: w.portfolioProjects.length,
            },
            body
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
        .slice(0, body.limit);

      return res.status(200).json({
        weights: MATCHING_WEIGHTS,
        items: ranked,
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
