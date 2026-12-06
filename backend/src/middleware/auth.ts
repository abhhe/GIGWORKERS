import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../utils/db';

export type UserRole = 'WORKER' | 'CUSTOMER' | 'ADMIN';

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  jti: string;
  exp?: number;
}

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  isSample: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      tokenPayload?: AuthTokenPayload;
    }
  }
}

export const AUTH_COOKIE_NAME = 'kaamsetu_token';

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }

  return null;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
    if (!decoded?.sub || !decoded?.role || !decoded?.jti) {
      return res.status(401).json({ error: 'Invalid authentication token' });
    }

    const revoked = await prisma.revokedToken.findUnique({
      where: { jti: decoded.jti },
      select: { id: true },
    });
    if (revoked) {
      return res.status(401).json({ error: 'Session has been logged out' });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        isSample: true,
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Account not found or inactive' });
    }

    req.user = {
      ...user,
      role: user.role as UserRole,
    };
    req.tokenPayload = decoded;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }

    return next();
  };
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);
    if (!token) return next();

    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
    if (!decoded?.sub || !decoded?.role || !decoded?.jti) return next();

    const revoked = await prisma.revokedToken.findUnique({
      where: { jti: decoded.jti },
      select: { id: true },
    });
    if (revoked) return next();

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        isSample: true,
      },
    });

    if (user && user.isActive) {
      req.user = { ...user, role: user.role as UserRole };
      req.tokenPayload = decoded;
    }
  } catch {
    // Ignore invalid optional token
  }
  return next();
}
