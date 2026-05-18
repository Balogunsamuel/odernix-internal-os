import type { Response } from 'express';
import {
  createReportSchema,
  updateReportStatusSchema,
  reportFilterSchema,
  paginationQuerySchema,
  getMonthLabel,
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

export async function getReports(req: AuthRequest, res: Response): Promise<void> {
  try {
    const filters = reportFilterSchema.safeParse(req.query);
    const pagination = paginationQuerySchema.safeParse(req.query);
    const page = pagination.success ? pagination.data.page : 1;
    const limit = pagination.success ? pagination.data.limit : 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (filters.success) {
      if (filters.data.userId) where.userId = filters.data.userId;
      if (filters.data.month) where.month = Number(filters.data.month);
      if (filters.data.year) where.year = Number(filters.data.year);
      if (filters.data.status) where.status = filters.data.status;
    }

    const [reports, total] = await Promise.all([
      prisma.monthlyReport.findMany({
        where,
        include: {
          user: {
            select: { id: true, name: true, department: true },
          },
        },
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.monthlyReport.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);
    paginatedResponse(res, reports, {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    });
  } catch (error) {
    logger.error('Get reports error', { error });
    errorResponse(res, 'Failed to fetch reports', 500);
  }
}

export async function getMissingReports(req: AuthRequest, res: Response): Promise<void> {
  try {
    const now = new Date();
    const currentMonth = now.getMonth() + 1; // 1-12
    const currentYear = now.getFullYear();

    // Get all active STAFF users (ADMIN and MD don't submit reports)
    const activeStaff = await prisma.user.findMany({
      where: { isActive: true, role: 'STAFF' },
      select: { id: true, name: true, email: true, department: true },
    });

    // Get users who have submitted for current month
    const submittedReports = await prisma.monthlyReport.findMany({
      where: {
        month: currentMonth,
        year: currentYear,
      },
      select: { userId: true },
    });

    const submittedUserIds = new Set(submittedReports.map((r) => r.userId));

    // Calculate days overdue (reports due on 30th, or 28th for February)
    const dayOfMonth = now.getDate();
    const isFebruary = currentMonth === 2;
    const dueDay = isFebruary ? 28 : 30;
    const daysOverdue = dayOfMonth > dueDay ? dayOfMonth - dueDay : 0;

    // Find missing users
    const missingUsers = activeStaff
      .filter((user) => !submittedUserIds.has(user.id))
      .map((user) => ({
        ...user,
        daysOverdue,
      }));

    successResponse(res, missingUsers);
  } catch (error) {
    logger.error('Get missing reports error', { error });
    errorResponse(res, 'Failed to fetch missing reports', 500);
  }
}

export async function getReportById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const report = await prisma.monthlyReport.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
      },
    });

    if (!report) {
      notFoundResponse(res, 'Report');
      return;
    }

    // Check ownership (unless admin/md who can review all reports)
    if (
      report.userId !== req.user!.userId &&
      req.user!.role !== 'ADMIN' &&
      req.user!.role !== 'MD'
    ) {
      forbiddenResponse(res, 'Access denied');
      return;
    }

    successResponse(res, report);
  } catch (error) {
    logger.error('Get report by id error', { error });
    errorResponse(res, 'Failed to fetch report', 500);
  }
}

export async function createReport(req: AuthRequest, res: Response): Promise<void> {
  try {
    // Only STAFF can submit reports
    if (req.user!.role !== 'STAFF') {
      forbiddenResponse(res, 'Only Staff members can submit reports. Admin/MD can only review reports.');
      return;
    }

    const validation = createReportSchema.safeParse(req.body);
    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const data = validation.data;
    const userId = req.user!.userId;

    // Check if report already exists for this month
    const existing = await prisma.monthlyReport.findUnique({
      where: {
        userId_month_year: {
          userId,
          month: data.month,
          year: data.year,
        },
      },
    });

    if (existing) {
      errorResponse(res, 'Report already exists for this month', 409);
      return;
    }

    const monthLabel = getMonthLabel(data.month, data.year);

    const report = await prisma.monthlyReport.create({
      data: {
        userId,
        month: data.month,
        year: data.year,
        monthLabel,
        activities: data.activities,
        challenges: data.challenges,
        nextPlan: data.nextPlan,
      },
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
      },
    });

    successResponse(res, report, 'Report submitted successfully', 201);
  } catch (error) {
    logger.error('Create report error', { error });
    errorResponse(res, 'Failed to create report', 500);
  }
}

export async function updateReportStatus(req: AuthRequest, res: Response): Promise<void> {
  try {
    // Only ADMIN/MD can review reports
    if (req.user!.role === 'STAFF') {
      forbiddenResponse(res, 'Only Admin/MD can review reports');
      return;
    }

    const { id } = req.params;
    const validation = updateReportStatusSchema.safeParse(req.body);

    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const existing = await prisma.monthlyReport.findUnique({ where: { id } });
    if (!existing) {
      notFoundResponse(res, 'Report');
      return;
    }

    const report = await prisma.monthlyReport.update({
      where: { id },
      data: {
        status: validation.data.status,
        reviewedBy: req.user!.userId,
        reviewedAt: new Date(),
      },
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
      },
    });

    successResponse(res, report, 'Report status updated');
  } catch (error) {
    logger.error('Update report status error', { error });
    errorResponse(res, 'Failed to update report status', 500);
  }
}
