import { Router, Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  analyzeIssueImage,
  answerWorkerQuestion,
  generateJobDescription,
  generatePortfolioDescription,
  getAiStatus,
  parseNaturalLanguageSearch,
  parseVoiceProfileTranscript,
  testAiConnectivity,
} from '../services/ai.service';
import { calculateProfileCompletion } from '../services/profileCompletion.service';
import { prisma } from '../utils/db';
import { detectImageFormatByMagicBytes, imageUploadMiddleware } from '../utils/uploadSecurity';

const router = Router();

const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: { error: 'Too many AI requests, please try again later' },
});

router.use(aiRateLimiter);

const parseSearchSchema = z.object({
  query: z.string().trim().min(3, 'Please enter a search description').max(400),
});

const portfolioAssistSchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  workPerformed: z.string().trim().min(5, 'Please describe the work performed').max(600),
  materialsUsed: z.string().trim().max(200).optional(),
  duration: z.string().trim().max(60).optional(),
  rawDescription: z.string().trim().max(800).optional(),
  consentConfirmed: z.boolean().refine((v) => v === true, {
    message: 'User consent is required before AI-assisted processing',
  }),
});

const voiceParseSchema = z.object({
  transcript: z.string().trim().min(3, 'Transcript is required').max(800),
  language: z.string().trim().max(10).default('en'),
});

const jobDescriptionSchema = z.object({
  title: z.string().trim().min(3).max(140),
  tradeCategory: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  workType: z.string().trim().max(40).optional(),
  rawRequirements: z.string().trim().min(5).max(1000),
  consentConfirmed: z.boolean().refine((v) => v === true, {
    message: 'User consent is required',
  }),
});

const workerAssistantSchema = z.object({
  question: z.string().trim().min(3, 'Please enter a question').max(500),
});

router.get('/status', (_req: Request, res: Response) => {
  return res.status(200).json(getAiStatus());
});

router.post(
  '/status/test',
  requireAuth,
  requireRole('ADMIN'),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await testAiConnectivity();
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/parse-search',
  optionalAuth,
  validateBody(parseSearchSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { query } = req.body as z.infer<typeof parseSearchSchema>;
      const result = await parseNaturalLanguageSearch(query);
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/portfolio-description',
  requireAuth,
  requireRole('WORKER'),
  validateBody(portfolioAssistSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as z.infer<typeof portfolioAssistSchema>;
      const result = await generatePortfolioDescription(body);

      await prisma.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: 'AI_PORTFOLIO_DRAFT',
          entityType: 'WorkerProfile',
          entityId: req.user!.id,
          details: JSON.stringify({ mode: result.mode }),
        },
      });

      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/register-voice-parse',
  optionalAuth,
  validateBody(voiceParseSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { transcript, language } = req.body as z.infer<typeof voiceParseSchema>;
      const result = await parseVoiceProfileTranscript(transcript, language);
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/voice-parse',
  requireAuth,
  requireRole('WORKER'),
  validateBody(voiceParseSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { transcript, language } = req.body as z.infer<typeof voiceParseSchema>;
      const result = await parseVoiceProfileTranscript(transcript, language);
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/job-description',
  requireAuth,
  requireRole('CUSTOMER'),
  validateBody(jobDescriptionSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as z.infer<typeof jobDescriptionSchema>;
      const result = await generateJobDescription(body);
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/worker-assistant',
  requireAuth,
  requireRole('WORKER'),
  validateBody(workerAssistantSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { question } = req.body as z.infer<typeof workerAssistantSchema>;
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
      if (!user?.workerProfile) {
        return res.status(404).json({ error: 'Worker profile not found' });
      }
      const completion = calculateProfileCompletion({
        fullName: user.fullName,
        profile: user.workerProfile,
        skillsCount: user.workerProfile.skills.length,
        projectsCount: user.workerProfile.portfolioProjects.length,
      });

      const result = await answerWorkerQuestion({
        question,
        profession: user.workerProfile.profession,
        skills: user.workerProfile.skills.map((s) => s.skill.name),
        completionPercentage: completion.percentage,
        missingItems: completion.missingItems,
      });
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/analyze-issue',
  requireAuth,
  requireRole('CUSTOMER'),
  imageUploadMiddleware.single('image'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ error: 'Site issue photo is required' });
      }
      const detected = detectImageFormatByMagicBytes(file.buffer);
      if (!detected) {
        return res.status(400).json({ error: 'Invalid image file signature' });
      }
      const note = typeof req.body?.note === 'string' ? req.body.note : undefined;
      const result = await analyzeIssueImage({
        imageBuffer: file.buffer,
        mimeType: file.mimetype,
        note,
      });
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
