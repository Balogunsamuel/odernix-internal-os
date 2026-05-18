import type { Response } from 'express';
import {
  createActionItemSchema,
  updateActionItemSchema,
  actionItemFilterSchema,
  paginationQuerySchema,
} from '@odernix/shared';
import { prisma } from '../lib/prisma.js';
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  paginatedResponse,
} from '../utils/response.js';
import type { AuthRequest } from '../middleware/auth.js';
import { logger } from '../lib/logger.js';

export async function getActionItems(req: AuthRequest, res: Response): Promise<void> {
  try {
    const filters = actionItemFilterSchema.safeParse(req.query);
    const pagination = paginationQuerySchema.safeParse(req.query);
    const page = pagination.success ? pagination.data.page : 1;
    const limit = pagination.success ? pagination.data.limit : 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (filters.success) {
      if (filters.data.status) where.status = filters.data.status;
      if (filters.data.priority) where.priority = filters.data.priority;
      if (filters.data.ownerId) where.ownerId = filters.data.ownerId;
      if (filters.data.ownerName) {
        where.ownerName = { contains: filters.data.ownerName, mode: 'insensitive' };
      }
    }

    const [items, total] = await Promise.all([
      prisma.actionItem.findMany({
        where,
        orderBy: [
          { priority: 'desc' },
          { deadline: 'asc' },
          { createdAt: 'desc' },
        ],
        skip,
        take: limit,
      }),
      prisma.actionItem.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);
    paginatedResponse(res, items, {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    });
  } catch (error) {
    logger.error('Get action items error', { error });
    errorResponse(res, 'Failed to fetch action items', 500);
  }
}

export async function getActionItemById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const item = await prisma.actionItem.findUnique({
      where: { id },
    });

    if (!item) {
      notFoundResponse(res, 'Action item');
      return;
    }

    successResponse(res, item);
  } catch (error) {
    logger.error('Get action item by id error', { error });
    errorResponse(res, 'Failed to fetch action item', 500);
  }
}

export async function createActionItem(req: AuthRequest, res: Response): Promise<void> {
  try {
    const validation = createActionItemSchema.safeParse(req.body);
    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const data = validation.data;

    const item = await prisma.actionItem.create({
      data: {
        title: data.title,
        description: data.description || null,
        ownerId: data.ownerId || null,
        ownerName: data.ownerName,
        deadline: data.deadline ? new Date(data.deadline) : null,
        priority: data.priority,
        meetingRef: data.meetingRef || null,
      },
    });

    successResponse(res, item, 'Action item created', 201);
  } catch (error) {
    logger.error('Create action item error', { error });
    errorResponse(res, 'Failed to create action item', 500);
  }
}

export async function updateActionItem(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const validation = updateActionItemSchema.safeParse(req.body);

    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const existing = await prisma.actionItem.findUnique({ where: { id } });
    if (!existing) {
      notFoundResponse(res, 'Action item');
      return;
    }

    const data = validation.data;
    const updateData: Record<string, unknown> = {};

    if (data.title) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description || null;
    if (data.ownerId !== undefined) updateData.ownerId = data.ownerId || null;
    if (data.ownerName) updateData.ownerName = data.ownerName;
    if (data.deadline !== undefined) {
      updateData.deadline = data.deadline ? new Date(data.deadline) : null;
    }
    if (data.status) updateData.status = data.status;
    if (data.priority) updateData.priority = data.priority;
    if (data.meetingRef !== undefined) updateData.meetingRef = data.meetingRef || null;

    const item = await prisma.actionItem.update({
      where: { id },
      data: updateData,
    });

    successResponse(res, item, 'Action item updated');
  } catch (error) {
    logger.error('Update action item error', { error });
    errorResponse(res, 'Failed to update action item', 500);
  }
}

export async function deleteActionItem(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    // Only ADMIN and MD roles can delete action items
    if (!req.user || !['ADMIN', 'MD'].includes(req.user.role)) {
      errorResponse(res, 'Only management can delete action items', 403);
      return;
    }

    const existing = await prisma.actionItem.findUnique({ where: { id } });
    if (!existing) {
      notFoundResponse(res, 'Action item');
      return;
    }

    await prisma.actionItem.delete({ where: { id } });

    successResponse(res, null, 'Action item deleted');
  } catch (error) {
    logger.error('Delete action item error', { error });
    errorResponse(res, 'Failed to delete action item', 500);
  }
}

// Cron job function to mark overdue items
export async function markOverdueItems(): Promise<number> {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const result = await prisma.actionItem.updateMany({
    where: {
      deadline: { lt: now },
      status: { notIn: ['DONE', 'OVERDUE'] },
    },
    data: { status: 'OVERDUE' },
  });

  return result.count;
}
