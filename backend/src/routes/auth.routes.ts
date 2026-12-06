import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env';
import { AUTH_COOKIE_NAME, requireAuth, UserRole } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';
import { prisma } from '../utils/db';
import { sanitizeCustomerProfile, sanitizeUser, sanitizeWorkerProfile } from '../utils/sanitize';
import { generateUniqueWorkerCode } from '../utils/workerCode';

const router = Router();

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: { error: 'Too many authentication attempts, please try again later' },
});

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .regex(/[A-Za-z]/, 'Password must include at least one letter')
  .regex(/[0-9]/, 'Password must include at least one number');

const phoneSchema = z
  .string()
  .trim()
  .regex(/^[0-9]{10,15}$/, 'Phone must be 10 to 15 digits')
  .optional()
  .or(z.literal('').transform(() => undefined));

const emailSchema = z
  .string()
  .trim()
  .email('Invalid email format')
  .transform((v) => v.toLowerCase())
  .optional()
  .or(z.literal('').transform(() => undefined));

const registerWorkerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(100),
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    profession: z.string().trim().min(2, 'Profession is required').max(80),
    city: z.string().trim().min(2, 'City is required').max(80),
    area: z.string().trim().max(100).default(''),
    experienceYears: z.coerce.number().int().min(0).max(60).default(0),
    preferredLanguage: z.enum(['en', 'hi', 'te', 'ta', 'kn', 'mr', 'bn']).default('en'),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Either email or phone is required',
    path: ['email'],
  });

const registerCustomerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(100),
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    customerType: z.enum(['INDIVIDUAL', 'CONTRACTOR', 'BUSINESS']).default('INDIVIDUAL'),
    city: z.string().trim().min(2, 'City is required').max(80),
    area: z.string().trim().max(100).default(''),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Either email or phone is required',
    path: ['email'],
  });

const loginSchema = z
  .object({
    identifier: z.string().trim().min(1).optional(),
    email: z.string().trim().min(1).optional(),
    phone: z.string().trim().min(1).optional(),
    password: z.string().min(1, 'Password is required'),
  })
  .refine((data) => Boolean(data.identifier || data.email || data.phone), {
    message: 'Email or phone is required',
    path: ['identifier'],
  });

function rejectPrivilegedRoleOverride(req: Request, res: Response, next: NextFunction) {
  if (req.body && typeof req.body === 'object' && 'role' in req.body) {
    return res.status(403).json({ error: 'Role cannot be specified during registration' });
  }
  return next();
}

function signAuthToken(userId: string, role: UserRole) {
  const jti = crypto.randomUUID();
  const token = jwt.sign({ sub: userId, role, jti }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
  return { token, jti };
}

function setAuthCookie(res: Response, token: string) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

async function ensureNoDuplicateAccount(email?: string, phone?: string) {
  const orConditions = [];
  if (email) orConditions.push({ email });
  if (phone) orConditions.push({ phone });
  if (orConditions.length === 0) return;

  const existing = await prisma.user.findFirst({
    where: { OR: orConditions },
    select: { id: true, email: true, phone: true },
  });

  if (existing) {
    throw new AppError(409, 'An account with this email or phone already exists');
  }
}

router.post(
  '/register/worker',
  authRateLimiter,
  rejectPrivilegedRoleOverride,
  validateBody(registerWorkerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = req.body as z.infer<typeof registerWorkerSchema>;
      await ensureNoDuplicateAccount(data.email, data.phone);

      const passwordHash = await bcrypt.hash(data.password, 10);

      const result = await prisma.$transaction(async (tx) => {
        const workerCode = await generateUniqueWorkerCode(tx);
        const user = await tx.user.create({
          data: {
            fullName: data.fullName,
            email: data.email ?? null,
            phone: data.phone ?? null,
            passwordHash,
            role: 'WORKER',
            isActive: true,
            isSample: false,
          },
        });

        const workerProfile = await tx.workerProfile.create({
          data: {
            userId: user.id,
            workerCode,
            profession: data.profession,
            city: data.city,
            area: data.area,
            experienceYears: data.experienceYears,
            preferredLanguage: data.preferredLanguage,
            kaamScore: 10,
            kaamScoreBreakdown: JSON.stringify({
              profileCompleteness: 10,
              portfolioDepth: 0,
              platformVerification: 0,
              completedJobs: 0,
              customerReviews: 0,
            }),
          },
        });

        return { user, workerProfile };
      });

      const { token } = signAuthToken(result.user.id, 'WORKER');
      setAuthCookie(res, token);

      return res.status(201).json({
        user: sanitizeUser(result.user),
        workerProfile: sanitizeWorkerProfile(result.workerProfile),
        token,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/register/customer',
  authRateLimiter,
  rejectPrivilegedRoleOverride,
  validateBody(registerCustomerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = req.body as z.infer<typeof registerCustomerSchema>;
      await ensureNoDuplicateAccount(data.email, data.phone);

      const passwordHash = await bcrypt.hash(data.password, 10);

      const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            fullName: data.fullName,
            email: data.email ?? null,
            phone: data.phone ?? null,
            passwordHash,
            role: 'CUSTOMER',
            isActive: true,
            isSample: false,
          },
        });

        const customerProfile = await tx.customerProfile.create({
          data: {
            userId: user.id,
            customerType: data.customerType,
            city: data.city,
            area: data.area,
          },
        });

        return { user, customerProfile };
      });

      const { token } = signAuthToken(result.user.id, 'CUSTOMER');
      setAuthCookie(res, token);

      return res.status(201).json({
        user: sanitizeUser(result.user),
        customerProfile: sanitizeCustomerProfile(result.customerProfile),
        token,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/login',
  authRateLimiter,
  validateBody(loginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as z.infer<typeof loginSchema>;
      const rawIdentifier = (body.identifier || body.email || body.phone || '').trim();
      const normalizedEmail = rawIdentifier.toLowerCase();

      const user = await prisma.user.findFirst({
        where: {
          OR: [{ email: normalizedEmail }, { phone: rawIdentifier }],
        },
      });

      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (!user.isActive) {
        return res.status(403).json({ error: 'Account is deactivated' });
      }

      const passwordValid = await bcrypt.compare(body.password, user.passwordHash);
      if (!passwordValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const { token } = signAuthToken(user.id, user.role as UserRole);
      setAuthCookie(res, token);

      return res.status(200).json({
        user: sanitizeUser(user),
        token,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post('/logout', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (req.tokenPayload?.jti) {
      const expiresAt = req.tokenPayload.exp
        ? new Date(req.tokenPayload.exp * 1000)
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      await prisma.revokedToken.upsert({
        where: { jti: req.tokenPayload.jti },
        update: {},
        create: {
          jti: req.tokenPayload.jti,
          expiresAt,
        },
      });

      // Best-effort cleanup of expired revoked tokens
      await prisma.revokedToken
        .deleteMany({ where: { expiresAt: { lt: new Date() } } })
        .catch(() => {});
    }

    res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        workerProfile: true,
        customerProfile: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.status(200).json({
      user: sanitizeUser(user),
      workerProfile: user.workerProfile ? sanitizeWorkerProfile(user.workerProfile) : null,
      customerProfile: user.customerProfile ? sanitizeCustomerProfile(user.customerProfile) : null,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
