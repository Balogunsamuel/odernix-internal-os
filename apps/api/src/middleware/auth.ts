import type { Request, Response, NextFunction } from 'express';
import type { Role } from '@prisma/client';
import { verifyAccessToken, type TokenPayload } from '../utils/jwt.js';
import { unauthorizedResponse, forbiddenResponse } from '../utils/response.js';
import { prisma } from '../lib/prisma.js';
import { logger } from '../lib/logger.js';

export interface AuthRequest extends Request {
  user?: TokenPayload & { name: string; department: string };
}

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      unauthorizedResponse(res, 'No token provided');
      return;
    }

    const token = authHeader.split(' ')[1];
    const payload = verifyAccessToken(token);

    if (!payload) {
      unauthorizedResponse(res, 'Invalid or expired token');
      return;
    }

    // Fetch user from database (also check soft delete)
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        isActive: true,
        deletedAt: true,
      },
    });

    if (!user || !user.isActive || user.deletedAt) {
      unauthorizedResponse(res, 'User not found or inactive');
      return;
    }

    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      department: user.department,
    };

    next();
  } catch (error) {
    logger.error('Authentication error', { error });
    unauthorizedResponse(res, 'Authentication failed');
  }
}

export function authorize(...allowedRoles: Role[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      unauthorizedResponse(res, 'Not authenticated');
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      forbiddenResponse(res, 'Insufficient permissions');
      return;
    }

    next();
  };
}

// Shorthand middleware for common role checks
export const adminOnly = authorize('ADMIN', 'MD');
export const mdOnly = authorize('MD');
export const staffAndAbove = authorize('STAFF', 'ADMIN', 'MD');
