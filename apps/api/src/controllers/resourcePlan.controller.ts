import type { Response } from 'express';
import {
  createResourcePlanSchema,
  updateResourcePlanSchema,
  resourcePlanFilterSchema,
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

function calculateMaterialTotal(quantity: number, unitCost: number): number {
  return Math.round(quantity * unitCost * 100) / 100;
}

function calculateLabourTotal(count: number, dailyRate: number, days: number): number {
  return Math.round(count * dailyRate * days * 100) / 100;
}

function calculateEquipmentTotal(count: number, dailyCost: number, days: number): number {
  return Math.round(count * dailyCost * days * 100) / 100;
}

export async function getResourcePlans(req: AuthRequest, res: Response): Promise<void> {
  try {
    const filters = resourcePlanFilterSchema.safeParse(req.query);
    const pagination = paginationQuerySchema.safeParse(req.query);
    const page = pagination.success ? pagination.data.page : 1;
    const limit = pagination.success ? pagination.data.limit : 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (filters.success) {
      if (filters.data.status) where.status = filters.data.status;
      if (filters.data.site) where.site = filters.data.site;
      if (filters.data.userId) where.userId = filters.data.userId;
      if (filters.data.startDate || filters.data.endDate) {
        where.plannedDate = {};
        if (filters.data.startDate) {
          (where.plannedDate as Record<string, Date>).gte = new Date(filters.data.startDate);
        }
        if (filters.data.endDate) {
          (where.plannedDate as Record<string, Date>).lte = new Date(filters.data.endDate);
        }
      }
    }

    const [plans, total] = await Promise.all([
      prisma.resourcePlan.findMany({
        where,
        include: {
          user: {
            select: { id: true, name: true, department: true },
          },
          materials: true,
          labour: true,
          equipment: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.resourcePlan.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);
    paginatedResponse(res, plans, {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    });
  } catch (error) {
    logger.error('Get resource plans error', { error });
    errorResponse(res, 'Failed to fetch resource plans', 500);
  }
}

export async function getResourcePlanById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const plan = await prisma.resourcePlan.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
        materials: true,
        labour: true,
        equipment: true,
      },
    });

    if (!plan) {
      notFoundResponse(res, 'Resource plan');
      return;
    }

    successResponse(res, plan);
  } catch (error) {
    logger.error('Get resource plan by id error', { error });
    errorResponse(res, 'Failed to fetch resource plan', 500);
  }
}

export async function createResourcePlan(req: AuthRequest, res: Response): Promise<void> {
  try {
    const validation = createResourcePlanSchema.safeParse(req.body);
    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const data = validation.data;

    // Calculate totals for materials
    const materialsWithTotals = data.materials.map((m) => ({
      ...m,
      totalCost: calculateMaterialTotal(m.quantity, m.unitCost),
    }));

    // Calculate totals for labour
    const labourWithTotals = (data.labour || []).map((l) => ({
      ...l,
      totalCost: calculateLabourTotal(l.count, l.dailyRate, l.days),
    }));

    // Calculate totals for equipment
    const equipmentWithTotals = (data.equipment || []).map((e) => ({
      ...e,
      totalCost: calculateEquipmentTotal(e.count, e.dailyCost, e.days),
    }));

    // Calculate grand total
    const materialsCost = materialsWithTotals.reduce((sum, m) => sum + m.totalCost, 0);
    const labourCost = labourWithTotals.reduce((sum, l) => sum + l.totalCost, 0);
    const equipmentCost = equipmentWithTotals.reduce((sum, e) => sum + e.totalCost, 0);
    const estimatedCost = Math.round((materialsCost + labourCost + equipmentCost) * 100) / 100;

    const plan = await prisma.resourcePlan.create({
      data: {
        userId: req.user!.userId,
        activityName: data.activityName,
        site: data.site,
        plannedDate: new Date(data.plannedDate),
        estimatedCost,
        riskNotes: data.riskNotes || null,
        materials: {
          create: materialsWithTotals,
        },
        labour: {
          create: labourWithTotals,
        },
        equipment: {
          create: equipmentWithTotals,
        },
      },
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
        materials: true,
        labour: true,
        equipment: true,
      },
    });

    successResponse(res, plan, 'Resource plan created', 201);
  } catch (error) {
    logger.error('Create resource plan error', { error });
    errorResponse(res, 'Failed to create resource plan', 500);
  }
}

export async function updateResourcePlan(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const validation = updateResourcePlanSchema.safeParse(req.body);

    if (!validation.success) {
      errorResponse(res, 'Validation error', 400, validation.error.flatten());
      return;
    }

    const existing = await prisma.resourcePlan.findUnique({
      where: { id },
      include: { materials: true, labour: true, equipment: true },
    });

    if (!existing) {
      notFoundResponse(res, 'Resource plan');
      return;
    }

    // Only owner or admin can edit
    if (
      existing.userId !== req.user!.userId &&
      req.user!.role !== 'ADMIN' &&
      req.user!.role !== 'MD'
    ) {
      forbiddenResponse(res, 'You can only edit your own plans');
      return;
    }

    // Cannot edit approved/rejected plans unless admin/md
    if (
      (existing.status === 'APPROVED' || existing.status === 'REJECTED') &&
      req.user!.role !== 'ADMIN' &&
      req.user!.role !== 'MD'
    ) {
      forbiddenResponse(res, 'Cannot edit approved or rejected plans');
      return;
    }

    const data = validation.data;
    const updateData: Record<string, unknown> = {};

    if (data.activityName) updateData.activityName = data.activityName;
    if (data.site) updateData.site = data.site;
    if (data.plannedDate) updateData.plannedDate = new Date(data.plannedDate);
    if (data.riskNotes !== undefined) updateData.riskNotes = data.riskNotes || null;

    // Handle materials, labour, equipment updates
    if (data.materials) {
      // Delete existing and recreate
      await prisma.resourceMaterial.deleteMany({ where: { resourcePlanId: id } });
      const materialsWithTotals = data.materials.map((m) => ({
        resourcePlanId: id,
        name: m.name,
        quantity: m.quantity,
        unit: m.unit,
        unitCost: m.unitCost,
        totalCost: calculateMaterialTotal(m.quantity, m.unitCost),
      }));
      await prisma.resourceMaterial.createMany({ data: materialsWithTotals });
    }

    if (data.labour) {
      await prisma.resourceLabour.deleteMany({ where: { resourcePlanId: id } });
      const labourWithTotals = data.labour.map((l) => ({
        resourcePlanId: id,
        role: l.role,
        count: l.count,
        dailyRate: l.dailyRate,
        days: l.days,
        totalCost: calculateLabourTotal(l.count, l.dailyRate, l.days),
      }));
      await prisma.resourceLabour.createMany({ data: labourWithTotals });
    }

    if (data.equipment) {
      await prisma.resourceEquipment.deleteMany({ where: { resourcePlanId: id } });
      const equipmentWithTotals = data.equipment.map((e) => ({
        resourcePlanId: id,
        name: e.name,
        count: e.count,
        dailyCost: e.dailyCost,
        days: e.days,
        totalCost: calculateEquipmentTotal(e.count, e.dailyCost, e.days),
      }));
      await prisma.resourceEquipment.createMany({ data: equipmentWithTotals });
    }

    // Recalculate estimated cost
    const materials = await prisma.resourceMaterial.findMany({ where: { resourcePlanId: id } });
    const labour = await prisma.resourceLabour.findMany({ where: { resourcePlanId: id } });
    const equipment = await prisma.resourceEquipment.findMany({ where: { resourcePlanId: id } });

    const materialsCost = materials.reduce((sum, m) => sum + Number(m.totalCost), 0);
    const labourCost = labour.reduce((sum, l) => sum + Number(l.totalCost), 0);
    const equipmentCost = equipment.reduce((sum, e) => sum + Number(e.totalCost), 0);
    updateData.estimatedCost = Math.round((materialsCost + labourCost + equipmentCost) * 100) / 100;

    const plan = await prisma.resourcePlan.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
        materials: true,
        labour: true,
        equipment: true,
      },
    });

    successResponse(res, plan, 'Resource plan updated');
  } catch (error) {
    logger.error('Update resource plan error', { error });
    errorResponse(res, 'Failed to update resource plan', 500);
  }
}

export async function approveResourcePlan(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const existing = await prisma.resourcePlan.findUnique({ where: { id } });
    if (!existing) {
      notFoundResponse(res, 'Resource plan');
      return;
    }

    if (existing.status !== 'PENDING') {
      errorResponse(res, 'Can only approve pending plans', 400);
      return;
    }

    const plan = await prisma.resourcePlan.update({
      where: { id },
      data: {
        status: 'APPROVED',
        approvedById: req.user!.userId,
        approvedAt: new Date(),
      },
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
        materials: true,
        labour: true,
        equipment: true,
      },
    });

    successResponse(res, plan, 'Resource plan approved');
  } catch (error) {
    logger.error('Approve resource plan error', { error });
    errorResponse(res, 'Failed to approve resource plan', 500);
  }
}

export async function rejectResourcePlan(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const existing = await prisma.resourcePlan.findUnique({ where: { id } });
    if (!existing) {
      notFoundResponse(res, 'Resource plan');
      return;
    }

    if (existing.status !== 'PENDING') {
      errorResponse(res, 'Can only reject pending plans', 400);
      return;
    }

    const plan = await prisma.resourcePlan.update({
      where: { id },
      data: {
        status: 'REJECTED',
        approvedById: req.user!.userId,
        approvedAt: new Date(),
      },
      include: {
        user: {
          select: { id: true, name: true, department: true },
        },
        materials: true,
        labour: true,
        equipment: true,
      },
    });

    successResponse(res, plan, 'Resource plan rejected');
  } catch (error) {
    logger.error('Reject resource plan error', { error });
    errorResponse(res, 'Failed to reject resource plan', 500);
  }
}
