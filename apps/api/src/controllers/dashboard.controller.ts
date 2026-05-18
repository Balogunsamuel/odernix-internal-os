import type { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { successResponse, errorResponse } from '../utils/response.js';
import type { AuthRequest } from '../middleware/auth.js';
import { logger } from '../lib/logger.js';

const DAILY_TARGET = parseInt(process.env.PRODUCTION_DAILY_TARGET || '260');

export async function getDashboardData(req: AuthRequest, res: Response): Promise<void> {
  try {
    const now = new Date();
    const currentMonth = now.getMonth() + 1; // 1-12
    const currentYear = now.getFullYear();
    const startOfMonth = new Date(currentYear, now.getMonth(), 1);

    // Execute all queries in parallel for better performance
    const [
      activeStaff,
      monthlyReports,
      productionLogs,
      recentLogs,
      actionItems,
      pendingPlans,
    ] = await Promise.all([
      // Get all active STAFF users (only staff submit reports)
      prisma.user.findMany({
        where: { isActive: true, role: 'STAFF' },
        select: { id: true, name: true, email: true, department: true },
      }),
      // Get reports for current month
      prisma.monthlyReport.findMany({
        where: { month: currentMonth, year: currentYear },
        select: { userId: true },
      }),
      // Get production data for current month
      prisma.productionLog.findMany({
        where: { date: { gte: startOfMonth } },
        orderBy: { date: 'asc' },
      }),
      // Get recent site logs
      prisma.siteLog.findMany({
        take: 5,
        orderBy: { date: 'desc' },
        include: { user: { select: { name: true } } },
      }),
      // Get action items stats (only fetch needed fields)
      prisma.actionItem.findMany({
        where: { status: { not: 'DONE' } },
        select: { status: true, priority: true },
      }),
      // Get pending resource plans count
      prisma.resourcePlan.count({ where: { status: 'PENDING' } }),
    ]);

    // Process report data
    const submittedUserIds = new Set(monthlyReports.map((r) => r.userId));
    const dayOfMonth = now.getDate();
    const daysOverdue = dayOfMonth > 5 ? dayOfMonth - 5 : 0;

    const missingUsers = activeStaff
      .filter((user) => !submittedUserIds.has(user.id))
      .map((user) => ({ ...user, daysOverdue }));

    // Process production data
    const totalBlocks = productionLogs.reduce((sum, l) => sum + l.blocksProduced, 0);
    const totalCost = productionLogs.reduce((sum, l) => sum + Number(l.totalCost), 0);
    const avgCostPerBlock = totalBlocks > 0 ? Math.round((totalCost / totalBlocks) * 100) / 100 : 0;

    const productionTrend = productionLogs.map((l) => ({
      date: l.date.toISOString().split('T')[0],
      blocks: l.blocksProduced,
      target: DAILY_TARGET,
    }));

    // Process recent logs
    const formattedRecentLogs = recentLogs.map((log) => ({
      id: log.id,
      date: log.date.toISOString().split('T')[0],
      site: log.site,
      activity: log.activity.length > 100 ? log.activity.substring(0, 100) + '...' : log.activity,
      userName: log.user.name,
    }));

    // Process action items
    const overdueItems = actionItems.filter((item) => item.status === 'OVERDUE');
    const criticalItems = actionItems.filter((item) => item.priority === 'CRITICAL');

    // Q2 Revenue (placeholder - this would typically come from a financial system)
    const q2Revenue = {
      target: 500000000, // ₦500M
      actual: 0, // Would be calculated from actual revenue data
    };

    successResponse(res, {
      reports: {
        submitted: submittedUserIds.size,
        total: activeStaff.length,
        missing: missingUsers,
      },
      production: {
        totalBlocks,
        avgCostPerBlock,
        trend: productionTrend,
      },
      recentLogs: formattedRecentLogs,
      openActions: {
        total: actionItems.length,
        overdue: overdueItems.length,
        critical: criticalItems.length,
      },
      pendingPlans,
      q2Revenue,
    });
  } catch (error) {
    logger.error('Get dashboard data error', { error });
    errorResponse(res, 'Failed to fetch dashboard data', 500);
  }
}
