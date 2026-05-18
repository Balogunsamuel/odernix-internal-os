import type { Response } from 'express';
import {
  createProductionLogSchema,
  updateProductionLogSchema,
  productionFilterSchema,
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
import type { AuthRequest } from '../middleware/auth.js';
import { logger } from '../lib/logger.js';

const MARKET_RATE = parseInt(process.env.MARKET_RATE_PER_BLOCK || '800');
const DAILY_TARGET = parseInt(process.env.PRODUCTION_DAILY_TARGET || '260');

function calculateCostPerBlock(labourCost: number, otherCosts: number, blocks: number): number {
  if (blocks === 0) return 0;
  return Math.round(((labourCost + otherCosts) / blocks) * 100) / 100;
}

export async function getProductionLogs(req: AuthRequest, res: Response): Promise<void> {
  try {
    const filters = productionFilterSchema.safeParse(req.query);
    const pagination = paginationQuerySchema.safeParse(req.query);
    const page = pagination.success ? pagination.data.page : 1;
    const limit = pagination.success ? pagination.data.limit : 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (filters.success) {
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
      prisma.productionLog.findMany({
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
      prisma.productionLog.count({ where }),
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
    logger.error('Get production logs error', { error });
    errorResponse(res, 'Failed to fetch production logs', 500);
  }
}

export async function getProductionStats(req: AuthRequest, res: Response): Promise<void> {
  try {
    const filters = productionFilterSchema.safeParse(req.query);
    const where: Record<string, unknown> = {};

    if (filters.success) {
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

    // Default to current month if no dates specified
    if (!where.date) {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      where.date = { gte: startOfMonth };
    }

    const logs = await prisma.productionLog.findMany({
      where,
      orderBy: { date: 'asc' },
    });

    if (logs.length === 0) {
      successResponse(res, {
        totalBlocks: 0,
        avgCostPerBlock: 0,
        maxDayProduction: 0,
        consistencyScore: 0,
        trend: [],
      });
      return;
    }

    const totalBlocks = logs.reduce((sum, l) => sum + l.blocksProduced, 0);
    const totalCost = logs.reduce((sum, l) => sum + Number(l.totalCost), 0);
    const avgCostPerBlock = totalBlocks > 0 ? Math.round((totalCost / totalBlocks) * 100) / 100 : 0;
    const maxDayProduction = Math.max(...logs.map((l) => l.blocksProduced));
    const daysAboveTarget = logs.filter((l) => l.blocksProduced >= DAILY_TARGET).length;
    const consistencyScore = Math.round((daysAboveTarget / logs.length) * 100);

    const trend = logs.map((l) => ({
      date: l.date.toISOString().split('T')[0],
      blocks: l.blocksProduced,
      costPerBlock: Number(l.costPerBlock),
    }));

    successResponse(res, {
      totalBlocks,
      avgCostPerBlock,
      maxDayProduction,
      consistencyScore,
      trend,
    });
  } catch (error) {
    logger.error('Get production stats error', { error });
    errorResponse(res, 'Failed to fetch production stats', 500);
  }
}

export async function getProductionAnalysis(req: AuthRequest, res: Response): Promise<void> {
  try {
    // Get last 30 days of production
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const logs = await prisma.productionLog.findMany({
      where: { date: { gte: thirtyDaysAgo } },
    });

    if (logs.length === 0) {
      successResponse(res, {
        internalCost: 0,
        marketRate: MARKET_RATE,
        savingsPerBlock: MARKET_RATE,
        totalSavings: 0,
        totalBlocks: 0,
        recommendation: 'No production data available for analysis',
      });
      return;
    }

    const totalBlocks = logs.reduce((sum, l) => sum + l.blocksProduced, 0);
    const totalCost = logs.reduce((sum, l) => sum + Number(l.totalCost), 0);
    const internalCost = totalBlocks > 0 ? Math.round((totalCost / totalBlocks) * 100) / 100 : 0;
    const savingsPerBlock = Math.round((MARKET_RATE - internalCost) * 100) / 100;
    const totalSavings = Math.round(savingsPerBlock * totalBlocks);

    let recommendation: string;
    if (internalCost < MARKET_RATE * 0.7) {
      recommendation = 'Excellent! Internal production is highly cost-effective. Consider scaling up.';
    } else if (internalCost < MARKET_RATE) {
      recommendation = 'Good savings achieved. Look for opportunities to reduce labour costs further.';
    } else {
      recommendation = 'Internal cost exceeds market rate. Review production efficiency and cost drivers.';
    }

    successResponse(res, {
      internalCost,
      marketRate: MARKET_RATE,
      savingsPerBlock,
      totalSavings,
      totalBlocks,
      recommendation,
    });
  } catch (error) {
    logger.error('Get production analysis error', { error });
    errorResponse(res, 'Failed to fetch production analysis', 500);
  }
}

export async function createProductionLog(req: AuthRequest, res: Response): Promise<void> {
  try {
    const validation = createProductionLogSchema.safeParse(req.body);
    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const data = validation.data;
    const totalCost = data.labourCost + data.otherCosts;
    const costPerBlock = calculateCostPerBlock(data.labourCost, data.otherCosts, data.blocksProduced);

    const log = await prisma.productionLog.create({
      data: {
        userId: req.user!.userId,
        date: new Date(data.date),
        blocksProduced: data.blocksProduced,
        cementUsed: data.cementUsed,
        labourCost: data.labourCost,
        otherCosts: data.otherCosts,
        totalCost,
        costPerBlock,
        notes: data.notes || null,
      },
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
      },
    });

    successResponse(res, log, 'Production log created', 201);
  } catch (error) {
    logger.error('Create production log error', { error });
    errorResponse(res, 'Failed to create production log', 500);
  }
}

export async function updateProductionLog(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const validation = updateProductionLogSchema.safeParse(req.body);

    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const existing = await prisma.productionLog.findUnique({ where: { id } });
    if (!existing) {
      notFoundResponse(res, 'Production log');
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
    if (data.blocksProduced !== undefined) updateData.blocksProduced = data.blocksProduced;
    if (data.cementUsed !== undefined) updateData.cementUsed = data.cementUsed;
    if (data.labourCost !== undefined) updateData.labourCost = data.labourCost;
    if (data.otherCosts !== undefined) updateData.otherCosts = data.otherCosts;
    if (data.notes !== undefined) updateData.notes = data.notes || null;

    // Recalculate costs if any cost-related field changed
    const blocks = data.blocksProduced ?? existing.blocksProduced;
    const labour = data.labourCost ?? Number(existing.labourCost);
    const other = data.otherCosts ?? Number(existing.otherCosts);

    updateData.totalCost = labour + other;
    updateData.costPerBlock = calculateCostPerBlock(labour, other, blocks);

    const log = await prisma.productionLog.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
      },
    });

    successResponse(res, log, 'Production log updated');
  } catch (error) {
    logger.error('Update production log error', { error });
    errorResponse(res, 'Failed to update production log', 500);
  }
}

export async function deleteProductionLog(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const existing = await prisma.productionLog.findUnique({ where: { id } });
    if (!existing) {
      notFoundResponse(res, 'Production log');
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

    await prisma.productionLog.delete({ where: { id } });

    successResponse(res, null, 'Production log deleted');
  } catch (error) {
    logger.error('Delete production log error', { error });
    errorResponse(res, 'Failed to delete production log', 500);
  }
}
