import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { loginSchema, refreshTokenSchema } from '@odernix/shared';
import { prisma } from '../lib/prisma.js';
import { generateTokens, verifyRefreshToken } from '../utils/jwt.js';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
} from '../utils/response.js';
import type { AuthRequest } from '../middleware/auth.js';
import { logger } from '../lib/logger.js';

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const validation = loginSchema.safeParse(req.body);
    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const { email, password } = validation.data;

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        department: true,
        role: true,
        isActive: true,
      },
    });

    if (!user) {
      errorResponse(res, 'Invalid email or password', 401);
      return;
    }

    if (!user.isActive) {
      errorResponse(res, 'Account is deactivated', 401);
      return;
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      errorResponse(res, 'Invalid email or password', 401);
      return;
    }

    const tokens = generateTokens({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    // Set refresh token as httpOnly cookie
    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    successResponse(res, {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        department: user.department,
        role: user.role,
      },
    });
  } catch (error) {
    logger.error('Login error', { error });
    errorResponse(res, 'Login failed', 500);
  }
}

export async function refresh(req: Request, res: Response): Promise<void> {
  try {
    // Try to get refresh token from cookie first, then from body
    const refreshToken =
      req.cookies?.refreshToken || req.body?.refreshToken;

    if (!refreshToken) {
      unauthorizedResponse(res, 'No refresh token provided');
      return;
    }

    const payload = verifyRefreshToken(refreshToken);
    if (!payload) {
      unauthorizedResponse(res, 'Invalid or expired refresh token');
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      unauthorizedResponse(res, 'User not found or inactive');
      return;
    }

    const tokens = generateTokens({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    successResponse(res, {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        department: user.department,
        role: user.role,
      },
    });
  } catch (error) {
    logger.error('Refresh token error', { error });
    errorResponse(res, 'Token refresh failed', 500);
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.clearCookie('refreshToken');
  successResponse(res, null, 'Logged out successfully');
}

export async function me(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      unauthorizedResponse(res);
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user) {
      unauthorizedResponse(res, 'User not found');
      return;
    }

    successResponse(res, user);
  } catch (error) {
    logger.error('Get current user error', { error });
    errorResponse(res, 'Failed to fetch user', 500);
  }
}
