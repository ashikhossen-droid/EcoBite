import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { prisma, Role, UserStatus } from '@ecobite/db';
import { env, fail } from '../lib/core.js';

export interface AuthUser {
  id: string;
  role: Role;
  email: string;
  name: string;
  areaId: string | null;
  emailVerifiedAt: Date | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: '1d' });
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) {
    fail(res, 401, 'UNAUTHORIZED', 'Missing bearer token');
    return;
  }

  let sub: string;
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET) as { sub?: string };
    if (!payload.sub) throw new Error('Invalid token');
    sub = payload.sub;
  } catch {
    fail(res, 401, 'UNAUTHORIZED', 'Invalid or expired token');
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: sub },
    select: { id: true, role: true, status: true, email: true, name: true, areaId: true, emailVerifiedAt: true },
  });

  if (!user) {
    fail(res, 401, 'UNAUTHORIZED', 'User not found');
    return;
  }
  if (user.status === UserStatus.suspended) {
    fail(res, 403, 'SUSPENDED', 'Account is suspended');
    return;
  }

  req.user = user;
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      fail(res, 403, 'FORBIDDEN', 'You do not have permission for this action');
      return;
    }
    next();
  };
}
