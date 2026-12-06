import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';
import { recomputeWorkerKaamScore } from '../services/profileCompletion.service';
import { prisma } from '../utils/db';
import { parseJsonArray } from '../utils/sanitize';
import {
  deleteUploadedImageByUrl,
  projectMediaUploadMiddleware,
  saveValidatedProjectMedia,
} from '../utils/uploadSecurity';

const router = Router();

router.use(requireAuth, requireRole('WORKER'));

const createProjectSchema = z.object({
  title: z.string().trim().min(3, 'Project title must be at least 3 characters').max(120),
  category: z.string().trim().min(2, 'Work category is required').max(80),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  skillsDemonstrated: z.array(z.string().trim().min(1).max(60)).max(15).default([]),
  location: z.string().trim().max(120).default(''),
  completionDate: z.string().trim().max(40).default(''),
  duration: z.string().trim().max(60).default(''),
});

const updateProjectSchema = createProjectSchema.partial();

async function getOwnedWorkerProfile(userId: string) {
  const profile = await prisma.workerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!profile) {
    throw new AppError(404, 'Worker profile not found');
  }
  return profile;
}

function formatProject(project: {
  id: string;
  workerProfileId: string;
  title: string;
  category: string;
  description: string;
  skillsDemonstrated: string;
  location: string;
  completionDate: string;
  duration: string;
  isAiAssisted: boolean;
  provenance: string;
  createdAt: Date;
  updatedAt: Date;
  media?: Array<{
    id: string;
    imageUrl: string;
    mediaType: string;
    stage: string;
    caption: string;
    createdAt: Date;
  }>;
}) {
  return {
    id: project.id,
    workerProfileId: project.workerProfileId,
    title: project.title,
    category: project.category,
    description: project.description,
    skillsDemonstrated: parseJsonArray(project.skillsDemonstrated),
    location: project.location,
    completionDate: project.completionDate,
    duration: project.duration,
    isAiAssisted: project.isAiAssisted,
    provenance: project.provenance,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    media: project.media ?? [],
  };
}

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const worker = await getOwnedWorkerProfile(req.user!.id);
    const projects = await prisma.portfolioProject.findMany({
      where: { workerProfileId: worker.id },
      include: { media: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      items: projects.map(formatProject),
    });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/',
  validateBody(createProjectSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await getOwnedWorkerProfile(req.user!.id);
      const data = req.body as z.infer<typeof createProjectSchema>;

      const project = await prisma.portfolioProject.create({
        data: {
          workerProfileId: worker.id,
          title: data.title,
          category: data.category,
          description: data.description,
          skillsDemonstrated: JSON.stringify(data.skillsDemonstrated),
          location: data.location,
          completionDate: data.completionDate,
          completedPeriod: data.completionDate,
          duration: data.duration,
          provenance: 'SELF_REPORTED',
        },
        include: { media: true },
      });

      await recomputeWorkerKaamScore(worker.id);

      return res.status(201).json({
        project: formatProject(project),
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/:projectId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const worker = await getOwnedWorkerProfile(req.user!.id);
    const projectId = String(req.params.projectId);

    const project = await prisma.portfolioProject.findUnique({
      where: { id: projectId },
      include: { media: { orderBy: { createdAt: 'asc' } } },
    });

    if (!project) {
      return res.status(404).json({ error: 'Portfolio project not found' });
    }
    if (project.workerProfileId !== worker.id) {
      return res.status(403).json({ error: 'Forbidden: you do not own this project' });
    }

    return res.status(200).json({ project: formatProject(project) });
  } catch (err) {
    return next(err);
  }
});

router.put(
  '/:projectId',
  validateBody(updateProjectSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await getOwnedWorkerProfile(req.user!.id);
      const projectId = String(req.params.projectId);
      const existing = await prisma.portfolioProject.findUnique({
        where: { id: projectId },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Portfolio project not found' });
      }
      if (existing.workerProfileId !== worker.id) {
        return res.status(403).json({ error: 'Forbidden: you do not own this project' });
      }

      const data = req.body as z.infer<typeof updateProjectSchema>;
      const updated = await prisma.portfolioProject.update({
        where: { id: projectId },
        data: {
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.category !== undefined ? { category: data.category } : {}),
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(data.skillsDemonstrated !== undefined
            ? { skillsDemonstrated: JSON.stringify(data.skillsDemonstrated) }
            : {}),
          ...(data.location !== undefined ? { location: data.location } : {}),
          ...(data.completionDate !== undefined
            ? { completionDate: data.completionDate, completedPeriod: data.completionDate }
            : {}),
          ...(data.duration !== undefined ? { duration: data.duration } : {}),
        },
        include: { media: { orderBy: { createdAt: 'asc' } } },
      });

      return res.status(200).json({ project: formatProject(updated) });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete('/:projectId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const worker = await getOwnedWorkerProfile(req.user!.id);
    const projectId = String(req.params.projectId);
    const existing = await prisma.portfolioProject.findUnique({
      where: { id: projectId },
      include: { media: true },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Portfolio project not found' });
    }
    if (existing.workerProfileId !== worker.id) {
      return res.status(403).json({ error: 'Forbidden: you do not own this project' });
    }

    for (const m of existing.media) {
      deleteUploadedImageByUrl(m.imageUrl);
    }

    await prisma.portfolioProject.delete({ where: { id: projectId } });
    await recomputeWorkerKaamScore(worker.id);

    return res.status(200).json({ message: 'Project deleted successfully' });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/:projectId/media',
  projectMediaUploadMiddleware.array('images', 6),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await getOwnedWorkerProfile(req.user!.id);
      const projectId = String(req.params.projectId);
      const project = await prisma.portfolioProject.findUnique({
        where: { id: projectId },
      });

      if (!project) {
        return res.status(404).json({ error: 'Portfolio project not found' });
      }
      if (project.workerProfileId !== worker.id) {
        return res.status(403).json({ error: 'Forbidden: you do not own this project' });
      }

      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        return res.status(400).json({ error: 'At least one image file is required' });
      }

      const rawStage = typeof req.body.stage === 'string' ? req.body.stage.toUpperCase() : 'GENERAL';
      const stage = ['BEFORE', 'AFTER', 'GENERAL'].includes(rawStage) ? rawStage : 'GENERAL';
      const caption = typeof req.body.caption === 'string' ? req.body.caption.trim().slice(0, 140) : '';

      const createdMedia = [];
      for (const file of files) {
        const saved = saveValidatedProjectMedia(file);
        const media = await prisma.projectMedia.create({
          data: {
            portfolioProjectId: project.id,
            imageUrl: saved.url,
            mediaType: saved.mediaType,
            stage,
            caption,
          },
        });
        createdMedia.push(media);
      }

      return res.status(201).json({ media: createdMedia });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete('/:projectId/media/:mediaId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const worker = await getOwnedWorkerProfile(req.user!.id);
    const projectId = String(req.params.projectId);
    const mediaId = String(req.params.mediaId);

    const media = await prisma.projectMedia.findUnique({
      where: { id: mediaId },
      include: { portfolioProject: { select: { id: true, workerProfileId: true } } },
    });

    if (!media || media.portfolioProjectId !== projectId) {
      return res.status(404).json({ error: 'Project media not found' });
    }
    if (media.portfolioProject.workerProfileId !== worker.id) {
      return res.status(403).json({ error: 'Forbidden: you do not own this media' });
    }

    deleteUploadedImageByUrl(media.imageUrl);
    await prisma.projectMedia.delete({ where: { id: media.id } });

    return res.status(200).json({ message: 'Media deleted successfully' });
  } catch (err) {
    return next(err);
  }
});

export default router;
