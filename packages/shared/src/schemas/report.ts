import { z } from 'zod';

export const reportStatusSchema = z.enum(['SUBMITTED', 'REVIEWED', 'ACKNOWLEDGED']);
export type ReportStatus = z.infer<typeof reportStatusSchema>;

export const monthlyReportSchema = z.object({
  id: z.string(),
  userId: z.string(),
  month: z.number().min(1).max(12),
  year: z.number().min(2020).max(2100),
  monthLabel: z.string(),
  activities: z.string(),
  challenges: z.string(),
  nextPlan: z.string(),
  status: reportStatusSchema,
  reviewedBy: z.string().nullable().optional(),
  reviewedAt: z.string().or(z.date()).nullable().optional(),
  createdAt: z.string().or(z.date()),
  updatedAt: z.string().or(z.date()),
  user: z.object({
    id: z.string(),
    name: z.string(),
    department: z.string(),
  }).optional(),
});

export type MonthlyReport = z.infer<typeof monthlyReportSchema>;

// Only STAFF can create reports
export const createReportSchema = z.object({
  month: z.number().min(1).max(12),
  year: z.number().min(2020).max(2100),
  activities: z.string().min(10, 'Activities must be at least 10 characters'),
  challenges: z.string().min(1, 'Challenges section is required'),
  nextPlan: z.string().min(1, 'Next month plan is required'),
});

export type CreateReportInput = z.infer<typeof createReportSchema>;

// ADMIN/MD can update status (review reports)
export const updateReportStatusSchema = z.object({
  status: reportStatusSchema,
});

export type UpdateReportStatusInput = z.infer<typeof updateReportStatusSchema>;

export const reportFilterSchema = z.object({
  userId: z.string().optional(),
  month: z.number().optional(),
  year: z.number().optional(),
  status: reportStatusSchema.optional(),
});

export type ReportFilter = z.infer<typeof reportFilterSchema>;

export const missingReportUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  department: z.string(),
  daysOverdue: z.number(),
});

export type MissingReportUser = z.infer<typeof missingReportUserSchema>;

// Helper to generate month label
export const getMonthLabel = (month: number, year: number): string => {
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return `${monthNames[month - 1]} ${year}`;
};
