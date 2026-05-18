import { z } from 'zod';

export const siteLogSchema = z.object({
  id: z.string(),
  userId: z.string(),
  date: z.string().or(z.date()),
  site: z.string(),
  activity: z.string(),
  labourCount: z.number(),
  materialsUsed: z.string().nullable(),
  issues: z.string().nullable(),
  photos: z.array(z.string()),
  createdAt: z.string().or(z.date()),
  updatedAt: z.string().or(z.date()),
  user: z.object({
    id: z.string(),
    name: z.string(),
    department: z.string(),
  }).optional(),
});

export type SiteLog = z.infer<typeof siteLogSchema>;

export const createSiteLogSchema = z.object({
  date: z.string().or(z.date()),
  site: z.string().min(1, 'Site is required'),
  activity: z.string().min(5, 'Activity description must be at least 5 characters'),
  labourCount: z.coerce.number().int().min(0, 'Labour count cannot be negative'),
  materialsUsed: z.string().optional(),
  issues: z.string().optional(),
});

export type CreateSiteLogInput = z.infer<typeof createSiteLogSchema>;

export const updateSiteLogSchema = z.object({
  date: z.string().or(z.date()).optional(),
  site: z.string().optional(),
  activity: z.string().optional(),
  labourCount: z.coerce.number().int().min(0).optional(),
  materialsUsed: z.string().optional(),
  issues: z.string().optional(),
});

export type UpdateSiteLogInput = z.infer<typeof updateSiteLogSchema>;

export const siteLogFilterSchema = z.object({
  site: z.string().optional(),
  userId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type SiteLogFilter = z.infer<typeof siteLogFilterSchema>;
