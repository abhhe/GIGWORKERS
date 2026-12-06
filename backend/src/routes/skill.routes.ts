import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { prisma } from '../utils/db';

const router = Router();

export const SUPPORTED_OCCUPATIONS = [
  'Electrician',
  'Plumber',
  'Carpenter',
  'Mason',
  'Painter',
  'Welder',
  'Construction Labourer',
  'Furniture Craftsman',
  'Tile Installer',
  'Other Skilled Professional',
];

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const category = typeof req.query.occupation === 'string' ? req.query.occupation.trim() : '';

    const skills = await prisma.skill.findMany({
      where: {
        ...(q ? { name: { contains: q } } : {}),
        ...(category ? { category: { contains: category } } : {}),
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    return res.status(200).json({
      occupations: SUPPORTED_OCCUPATIONS,
      skills,
    });
  } catch (err) {
    return next(err);
  }
});

const SKILL_QUIZZES: Record<
  string,
  Array<{ id: string; question: string; options: string[]; correctIndex: number }>
> = {
  Electrician: [
    {
      id: 'e1',
      question: 'Which device protects a residential circuit from earth leakage shocks?',
      options: ['RCCB / ELCB', 'Voltmeter', 'Capacitor'],
      correctIndex: 0,
    },
    {
      id: 'e2',
      question: 'Standard colour for the Earth (ground) wire in Indian residential wiring is:',
      options: ['Red', 'Green', 'Blue'],
      correctIndex: 1,
    },
    {
      id: 'e3',
      question: 'Before working on an MCB distribution board, what is the first safety step?',
      options: ['Isolate main supply & test with tester', 'Use wet hands', 'Skip earthing'],
      correctIndex: 0,
    },
  ],
  Plumber: [
    {
      id: 'p1',
      question: 'Which pipe material is commonly used for hot and cold potable water lines?',
      options: ['CPVC', 'Cast Iron', 'Unlined Mild Steel'],
      correctIndex: 0,
    },
    {
      id: 'p2',
      question: 'What is used on threaded pipe joints to prevent water leakage?',
      options: ['PTFE (Teflon) tape', 'Sandpaper', 'Wood glue'],
      correctIndex: 0,
    },
    {
      id: 'p3',
      question: 'A P-trap under a sink is primarily used to:',
      options: ['Increase water pressure', 'Block sewer gases from entering', 'Filter drinking water'],
      correctIndex: 1,
    },
  ],
  Carpenter: [
    {
      id: 'c1',
      question: 'Which tool is used to check a 90-degree right angle on a wooden frame?',
      options: ['Try square', 'Plumb bob', 'Pipe wrench'],
      correctIndex: 0,
    },
    {
      id: 'c2',
      question: 'Which wood joint is strongest for a door frame corner?',
      options: ['Butt joint with glue only', 'Mortise and tenon joint', 'Tape joint'],
      correctIndex: 1,
    },
    {
      id: 'c3',
      question: 'BWP grade plywood stands for:',
      options: ['Boiling Water Proof', 'Basic Wood Plank', 'Brown Wall Panel'],
      correctIndex: 0,
    },
  ],
};

router.get(
  '/assessment',
  requireAuth,
  requireRole('WORKER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const wp = await prisma.workerProfile.findUnique({
        where: { userId: req.user!.id },
        select: { profession: true },
      });
      const trade = wp?.profession && SKILL_QUIZZES[wp.profession] ? wp.profession : 'Electrician';
      const questions = SKILL_QUIZZES[trade].map(({ id, question, options }) => ({
        id,
        question,
        options,
      }));
      return res.status(200).json({ trade, questions });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/assessment/submit',
  requireAuth,
  requireRole('WORKER'),
  validateBody(
    z.object({
      trade: z.string().trim().min(2),
      answers: z.record(z.string(), z.number().int().min(0).max(5)),
    })
  ),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { trade, answers } = req.body as { trade: string; answers: Record<string, number> };
      const quiz = SKILL_QUIZZES[trade] || SKILL_QUIZZES.Electrician;
      let correct = 0;
      for (const q of quiz) {
        if (answers[q.id] === q.correctIndex) correct += 1;
      }
      const passed = correct >= 2;
      const scorePercent = Math.round((correct / quiz.length) * 100);

      if (passed) {
        const wp = await prisma.workerProfile.findUnique({
          where: { userId: req.user!.id },
          select: { id: true, certifications: true },
        });
        if (wp && !wp.certifications.includes('KAAM-SETU Skill Quiz Passed')) {
          const updatedCert = wp.certifications
            ? `${wp.certifications}, KAAM-SETU Skill Quiz Passed (${trade})`
            : `KAAM-SETU Skill Quiz Passed (${trade})`;
          await prisma.workerProfile.update({
            where: { id: wp.id },
            data: { certifications: updatedCert },
          });
        }
      }

      return res.status(200).json({
        passed,
        correct,
        total: quiz.length,
        scorePercent,
        message: passed
          ? `Passed (${scorePercent}%)! Your profile now notes "KAAM-SETU Skill Quiz Passed (${trade})".`
          : `Scored ${scorePercent}%. You need at least 2/3 correct to pass.`,
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
