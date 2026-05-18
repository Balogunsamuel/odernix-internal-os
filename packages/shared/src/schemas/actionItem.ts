import { z } from 'zod';

export const actionStatusSchema = z.enum(['OPEN', 'IN_PROGRESS', 'DONE', 'OVERDUE']);
export type ActionStatus = z.infer<typeof actionStatusSchema>;

export const prioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export type Priority = z.infer<typeof prioritySchema>;

export const actionItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  ownerId: z.string().nullable(),
  ownerName: z.string(),
  deadline: z.string().or(z.date()).nullable(),
  status: actionStatusSchema,
  priority: prioritySchema,
  meetingRef: z.string().nullable(),
  createdAt: z.string().or(z.date()),
  updatedAt: z.string().or(z.date()),
});

export type ActionItem = z.infer<typeof actionItemSchema>;

export const createActionItemSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().optional(),
  ownerId: z.string().optional(),
  ownerName: z.string().min(1, 'Owner name is required'),
  deadline: z.string().or(z.date()).optional(),
  priority: prioritySchema.default('MEDIUM'),
  meetingRef: z.string().optional(),
});

export type CreateActionItemInput = z.infer<typeof createActionItemSchema>;

export const updateActionItemSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().optional(),
  ownerId: z.string().optional(),
  ownerName: z.string().optional(),
  deadline: z.string().or(z.date()).nullable().optional(),
  status: actionStatusSchema.optional(),
  priority: prioritySchema.optional(),
  meetingRef: z.string().optional(),
});

export type UpdateActionItemInput = z.infer<typeof updateActionItemSchema>;

export const actionItemFilterSchema = z.object({
  status: actionStatusSchema.optional(),
  priority: prioritySchema.optional(),
  ownerId: z.string().optional(),
  ownerName: z.string().optional(),
});

export type ActionItemFilter = z.infer<typeof actionItemFilterSchema>;
