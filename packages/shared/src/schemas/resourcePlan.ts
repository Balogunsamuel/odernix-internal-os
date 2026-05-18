import { z } from 'zod';

export const planStatusSchema = z.enum(['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED']);
export type PlanStatus = z.infer<typeof planStatusSchema>;

// Resource Material
export const resourceMaterialSchema = z.object({
  id: z.string(),
  resourcePlanId: z.string(),
  name: z.string(),
  quantity: z.string().or(z.number()),
  unit: z.string(),
  unitCost: z.string().or(z.number()),
  totalCost: z.string().or(z.number()),
});

export type ResourceMaterial = z.infer<typeof resourceMaterialSchema>;

export const createMaterialSchema = z.object({
  name: z.string().min(1, 'Material name is required'),
  quantity: z.number().min(0.01, 'Quantity must be greater than 0'),
  unit: z.string().min(1, 'Unit is required'),
  unitCost: z.number().min(0, 'Unit cost cannot be negative'),
});

export type CreateMaterialInput = z.infer<typeof createMaterialSchema>;

// Resource Labour
export const resourceLabourSchema = z.object({
  id: z.string(),
  resourcePlanId: z.string(),
  role: z.string(),
  count: z.number(),
  dailyRate: z.string().or(z.number()),
  days: z.number(),
  totalCost: z.string().or(z.number()),
});

export type ResourceLabour = z.infer<typeof resourceLabourSchema>;

export const createLabourSchema = z.object({
  role: z.string().min(1, 'Labour role is required'),
  count: z.number().int().min(1, 'Count must be at least 1'),
  dailyRate: z.number().min(0, 'Daily rate cannot be negative'),
  days: z.number().int().min(1, 'Days must be at least 1'),
});

export type CreateLabourInput = z.infer<typeof createLabourSchema>;

// Resource Equipment
export const resourceEquipmentSchema = z.object({
  id: z.string(),
  resourcePlanId: z.string(),
  name: z.string(),
  count: z.number(),
  dailyCost: z.string().or(z.number()),
  days: z.number(),
  totalCost: z.string().or(z.number()),
});

export type ResourceEquipment = z.infer<typeof resourceEquipmentSchema>;

export const createEquipmentSchema = z.object({
  name: z.string().min(1, 'Equipment name is required'),
  count: z.number().int().min(1, 'Count must be at least 1'),
  dailyCost: z.number().min(0, 'Daily cost cannot be negative'),
  days: z.number().int().min(1, 'Days must be at least 1'),
});

export type CreateEquipmentInput = z.infer<typeof createEquipmentSchema>;

// Resource Plan
export const resourcePlanSchema = z.object({
  id: z.string(),
  userId: z.string(),
  activityName: z.string(),
  site: z.string(),
  plannedDate: z.string().or(z.date()),
  status: planStatusSchema,
  materials: z.array(resourceMaterialSchema),
  labour: z.array(resourceLabourSchema),
  equipment: z.array(resourceEquipmentSchema),
  estimatedCost: z.string().or(z.number()),
  riskNotes: z.string().nullable(),
  approvedById: z.string().nullable(),
  approvedAt: z.string().or(z.date()).nullable(),
  createdAt: z.string().or(z.date()),
  updatedAt: z.string().or(z.date()),
  user: z.object({
    id: z.string(),
    name: z.string(),
    department: z.string(),
  }).optional(),
});

export type ResourcePlan = z.infer<typeof resourcePlanSchema>;

export const createResourcePlanSchema = z.object({
  activityName: z.string().min(3, 'Activity name must be at least 3 characters'),
  site: z.string().min(1, 'Site is required'),
  plannedDate: z.string().or(z.date()),
  materials: z.array(createMaterialSchema).min(1, 'At least one material is required'),
  labour: z.array(createLabourSchema).optional().default([]),
  equipment: z.array(createEquipmentSchema).optional().default([]),
  riskNotes: z.string().optional(),
});

export type CreateResourcePlanInput = z.infer<typeof createResourcePlanSchema>;

export const updateResourcePlanSchema = z.object({
  activityName: z.string().min(3).optional(),
  site: z.string().optional(),
  plannedDate: z.string().or(z.date()).optional(),
  materials: z.array(createMaterialSchema).optional(),
  labour: z.array(createLabourSchema).optional(),
  equipment: z.array(createEquipmentSchema).optional(),
  riskNotes: z.string().optional(),
  status: planStatusSchema.optional(),
});

export type UpdateResourcePlanInput = z.infer<typeof updateResourcePlanSchema>;

export const resourcePlanFilterSchema = z.object({
  status: planStatusSchema.optional(),
  site: z.string().optional(),
  userId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type ResourcePlanFilter = z.infer<typeof resourcePlanFilterSchema>;

export const approvalActionSchema = z.object({
  notes: z.string().optional(),
});

export type ApprovalActionInput = z.infer<typeof approvalActionSchema>;
