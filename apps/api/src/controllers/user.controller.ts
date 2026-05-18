import type { Response } from 'express';
import bcrypt from 'bcryptjs';
import { createUserSchema, updateUserSchema, userFilterSchema, paginationQuerySchema } from '@odernix/shared';
import { prisma } from '../lib/prisma.js';
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  paginatedResponse,
} from '../utils/response.js';
import type { AuthRequest } from '../middleware/auth.js';
import { logger } from '../lib/logger.js';

export async function getUsers(req: AuthRequest, res: Response): Promise<void> {
  try {
    const filters = userFilterSchema.safeParse(req.query);
    const pagination = paginationQuerySchema.safeParse(req.query);
    const page = pagination.success ? pagination.data.page : 1;
    const limit = pagination.success ? pagination.data.limit : 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (filters.success) {
      if (filters.data.role) where.role = filters.data.role;
      if (filters.data.department) where.department = filters.data.department;
      if (filters.data.isActive !== undefined) where.isActive = filters.data.isActive;
      if (filters.data.search) {
        where.OR = [
          { name: { contains: filters.data.search, mode: 'insensitive' } },
          { email: { contains: filters.data.search, mode: 'insensitive' } },
        ];
      }
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          department: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);
    paginatedResponse(res, users, {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    });
  } catch (error) {
    logger.error('Get users error', { error });
    errorResponse(res, 'Failed to fetch users', 500);
  }
}

export async function getUserById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      notFoundResponse(res, 'User');
      return;
    }

    successResponse(res, user);
  } catch (error) {
    logger.error('Get user by id error', { error });
    errorResponse(res, 'Failed to fetch user', 500);
  }
}

export async function createUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    const validation = createUserSchema.safeParse(req.body);
    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const { name, email, password, department, role } = validation.data;

    // Check if email already exists
    const existing = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existing) {
      errorResponse(res, 'Email already in use', 409);
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        passwordHash,
        department,
        role,
      },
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

    successResponse(res, user, 'User created successfully', 201);
  } catch (error) {
    logger.error('Create user error', { error });
    errorResponse(res, 'Failed to create user', 500);
  }
}

export async function updateUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const validation = updateUserSchema.safeParse(req.body);

    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const data = validation.data;

    // Check if user exists
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      notFoundResponse(res, 'User');
      return;
    }

    // If email is being changed, check for duplicates
    if (data.email && data.email.toLowerCase() !== existing.email) {
      const duplicate = await prisma.user.findUnique({
        where: { email: data.email.toLowerCase() },
      });
      if (duplicate) {
        errorResponse(res, 'Email already in use', 409);
        return;
      }
    }

    // Hash password if provided
    const updateData: Record<string, unknown> = { ...data };
    if (data.password) {
      updateData.passwordHash = await bcrypt.hash(data.password, 12);
      delete updateData.password;
    }
    if (data.email) {
      updateData.email = data.email.toLowerCase();
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    successResponse(res, user, 'User updated successfully');
  } catch (error) {
    logger.error('Update user error', { error });
    errorResponse(res, 'Failed to update user', 500);
  }
}

export async function deleteUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    // Check if user exists
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      notFoundResponse(res, 'User');
      return;
    }

    // Prevent self-deletion
    if (req.user?.userId === id) {
      errorResponse(res, 'Cannot delete your own account', 400);
      return;
    }

    // Soft delete by deactivating
    await prisma.user.update({
      where: { id },
      data: { isActive: false },
    });

    successResponse(res, null, 'User deactivated successfully');
  } catch (error) {
    logger.error('Delete user error', { error });
    errorResponse(res, 'Failed to delete user', 500);
  }
}
