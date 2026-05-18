import { z } from 'zod';

export const productionLogSchema = z.object({
  id: z.string(),
  userId: z.string(),
  date: z.string().or(z.date()),
  blocksProduced: z.number(),
  cementUsed: z.number(),
  labourCost: z.string().or(z.number()), // Decimal comes as string from Prisma
  otherCosts: z.string().or(z.number()),
  totalCost: z.string().or(z.number()),
  costPerBlock: z.string().or(z.number()),
  notes: z.string().nullable(),
  createdAt: z.string().or(z.date()),
  updatedAt: z.string().or(z.date()),
  user: z.object({
    id: z.string(),
    name: z.string(),
    department: z.string(),
  }).optional(),
});

export type ProductionLog = z.infer<typeof productionLogSchema>;

export const createProductionLogSchema = z.object({
  date: z.string().or(z.date()),
  blocksProduced: z.number().int().min(1, 'Blocks produced must be at least 1'),
  cementUsed: z.number().int().min(0, 'Cement used cannot be negative'),
  labourCost: z.number().min(0, 'Labour cost cannot be negative'),
  otherCosts: z.number().min(0, 'Other costs cannot be negative'),
  notes: z.string().optional(),
});

export type CreateProductionLogInput = z.infer<typeof createProductionLogSchema>;

export const updateProductionLogSchema = z.object({
  date: z.string().or(z.date()).optional(),
  blocksProduced: z.number().int().min(1).optional(),
  cementUsed: z.number().int().min(0).optional(),
  labourCost: z.number().min(0).optional(),
  otherCosts: z.number().min(0).optional(),
  notes: z.string().optional(),
});

export type UpdateProductionLogInput = z.infer<typeof updateProductionLogSchema>;

export const productionFilterSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  userId: z.string().optional(),
});

export type ProductionFilter = z.infer<typeof productionFilterSchema>;

export const productionStatsSchema = z.object({
  totalBlocks: z.number(),
  avgCostPerBlock: z.number(),
  maxDayProduction: z.number(),
  consistencyScore: z.number(), // Percentage of days meeting target
  trend: z.array(z.object({
    date: z.string(),
    blocks: z.number(),
    costPerBlock: z.number(),
  })),
});

export type ProductionStats = z.infer<typeof productionStatsSchema>;

export const productionAnalysisSchema = z.object({
  internalCost: z.number(),
  marketRate: z.number(),
  savingsPerBlock: z.number(),
  totalSavings: z.number(),
  recommendation: z.string(),
});

export type ProductionAnalysis = z.infer<typeof productionAnalysisSchema>;
