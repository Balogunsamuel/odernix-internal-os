import { z } from 'zod';

export const dashboardDataSchema = z.object({
  reports: z.object({
    submitted: z.number(),
    total: z.number(),
    missing: z.array(z.object({
      id: z.string(),
      name: z.string(),
      email: z.string(),
      department: z.string(),
      daysOverdue: z.number(),
    })),
  }),
  production: z.object({
    totalBlocks: z.number(),
    avgCostPerBlock: z.number(),
    trend: z.array(z.object({
      date: z.string(),
      blocks: z.number(),
      target: z.number(),
    })),
  }),
  recentLogs: z.array(z.object({
    id: z.string(),
    date: z.string(),
    site: z.string(),
    activity: z.string(),
    userName: z.string(),
  })),
  openActions: z.object({
    total: z.number(),
    overdue: z.number(),
    critical: z.number(),
  }),
  pendingPlans: z.number(),
  q2Revenue: z.object({
    target: z.number(),
    actual: z.number(),
  }),
});

export type DashboardData = z.infer<typeof dashboardDataSchema>;
