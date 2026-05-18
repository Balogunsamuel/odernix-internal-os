import type { Response } from 'express';
import {
  createSiteLogSchema,
  updateSiteLogSchema,
  siteLogFilterSchema,
  paginationQuerySchema,
} from '@odernix/shared';
import { prisma } from '../lib/prisma.js';
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  forbiddenResponse,
  paginatedResponse,
} from '../utils/response.js';
import { deleteFile } from '../lib/upload.js';
import type { AuthRequest } from '../middleware/auth.js';
import { logger } from '../lib/logger.js';

export async function getSiteLogs(req: AuthRequest, res: Response): Promise<void> {
  try {
    const filters = siteLogFilterSchema.safeParse(req.query);
    const pagination = paginationQuerySchema.safeParse(req.query);
    const page = pagination.success ? pagination.data.page : 1;
    const limit = pagination.success ? pagination.data.limit : 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (filters.success) {
      if (filters.data.site) where.site = filters.data.site;
      if (filters.data.userId) where.userId = filters.data.userId;
      if (filters.data.startDate || filters.data.endDate) {
        where.date = {};
        if (filters.data.startDate) {
          (where.date as Record<string, Date>).gte = new Date(filters.data.startDate);
        }
        if (filters.data.endDate) {
          (where.date as Record<string, Date>).lte = new Date(filters.data.endDate);
        }
      }
    }

    const [logs, total] = await Promise.all([
      prisma.siteLog.findMany({
        where,
        include: {
          user: {
            select: { id: true, name: true, department: true },
          },
        },
        orderBy: { date: 'desc' },
        skip,
        take: limit,
      }),
      prisma.siteLog.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);
    paginatedResponse(res, logs, {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    });
  } catch (error) {
    logger.error('Get site logs error', { error });
    errorResponse(res, 'Failed to fetch site logs', 500);
  }
}

export async function getSiteLogById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const log = await prisma.siteLog.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
      },
    });

    if (!log) {
      notFoundResponse(res, 'Site log');
      return;
    }

    // Check ownership (unless admin/md)
    if (
      log.userId !== req.user!.userId &&
      req.user!.role !== 'ADMIN' &&
      req.user!.role !== 'MD'
    ) {
      forbiddenResponse(res, 'Access denied');
      return;
    }

    successResponse(res, log);
  } catch (error) {
    logger.error('Get site log by id error', { error });
    errorResponse(res, 'Failed to fetch site log', 500);
  }
}

export async function createSiteLog(req: AuthRequest, res: Response): Promise<void> {
  try {
    const validation = createSiteLogSchema.safeParse(req.body);
    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const data = validation.data;

    // Get uploaded file paths
    const files = req.files as Express.Multer.File[] | undefined;
    const photos = files?.map((f) => f.filename) || [];

    const log = await prisma.siteLog.create({
      data: {
        userId: req.user!.userId,
        date: new Date(data.date),
        site: data.site,
        activity: data.activity,
        labourCount: data.labourCount,
        materialsUsed: data.materialsUsed || null,
        issues: data.issues || null,
        photos,
      },
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
      },
    });

    successResponse(res, log, 'Site log created successfully', 201);
  } catch (error) {
    logger.error('Create site log error', { error });
    errorResponse(res, 'Failed to create site log', 500);
  }
}

export async function updateSiteLog(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const validation = updateSiteLogSchema.safeParse(req.body);

    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const existing = await prisma.siteLog.findUnique({ where: { id } });
    if (!existing) {
      notFoundResponse(res, 'Site log');
      return;
    }

    // Check ownership (unless admin/md)
    if (
      existing.userId !== req.user!.userId &&
      req.user!.role !== 'ADMIN' &&
      req.user!.role !== 'MD'
    ) {
      forbiddenResponse(res, 'You can only edit your own logs');
      return;
    }

    const data = validation.data;
    const updateData: Record<string, unknown> = {};

    if (data.date) updateData.date = new Date(data.date);
    if (data.site) updateData.site = data.site;
    if (data.activity) updateData.activity = data.activity;
    if (data.labourCount !== undefined) updateData.labourCount = data.labourCount;
    if (data.materialsUsed !== undefined) updateData.materialsUsed = data.materialsUsed || null;
    if (data.issues !== undefined) updateData.issues = data.issues || null;

    // Handle new photos
    const files = req.files as Express.Multer.File[] | undefined;
    if (files && files.length > 0) {
      const newPhotos = files.map((f) => f.filename);
      updateData.photos = [...existing.photos, ...newPhotos];
    }

    const log = await prisma.siteLog.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
      },
    });

    successResponse(res, log, 'Site log updated');
  } catch (error) {
    logger.error('Update site log error', { error });
    errorResponse(res, 'Failed to update site log', 500);
  }
}

export async function deleteSiteLog(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const existing = await prisma.siteLog.findUnique({ where: { id } });
    if (!existing) {
      notFoundResponse(res, 'Site log');
      return;
    }

    // Check ownership (unless admin/md)
    if (
      existing.userId !== req.user!.userId &&
      req.user!.role !== 'ADMIN' &&
      req.user!.role !== 'MD'
    ) {
      forbiddenResponse(res, 'You can only delete your own logs');
      return;
    }

    // Delete associated photos
    for (const photo of existing.photos) {
      deleteFile(photo);
    }

    await prisma.siteLog.delete({ where: { id } });

    successResponse(res, null, 'Site log deleted');
  } catch (error) {
    logger.error('Delete site log error', { error });
    errorResponse(res, 'Failed to delete site log', 500);
  }
}
