import type { Response } from 'express';

interface SuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

interface PaginatedSuccessResponse<T> {
  success: true;
  data: T[];
  pagination: PaginationMeta;
  message?: string;
}

interface ErrorResponse {
  success: false;
  error: string;
  details?: unknown;
}

export function successResponse<T>(
  res: Response,
  data: T,
  message?: string,
  statusCode = 200
): Response {
  const response: SuccessResponse<T> = {
    success: true,
    data,
    ...(message && { message }),
  };
  return res.status(statusCode).json(response);
}

export function paginatedResponse<T>(
  res: Response,
  items: T[],
  pagination: PaginationMeta,
  message?: string,
  statusCode = 200
): Response {
  const response: PaginatedSuccessResponse<T> = {
    success: true,
    data: items,
    pagination,
  };
  if (message) {
    response.message = message;
  }
  return res.status(statusCode).json(response);
}

export function errorResponse(
  res: Response,
  error: string,
  statusCode = 400,
  details?: unknown
): Response {
  const response: ErrorResponse = {
    success: false,
    error,
  };
  if (details !== undefined) {
    response.details = details;
  }
  return res.status(statusCode).json(response);
}

export function notFoundResponse(res: Response, resource = 'Resource'): Response {
  return errorResponse(res, `${resource} not found`, 404);
}

export function unauthorizedResponse(res: Response, message = 'Unauthorized'): Response {
  return errorResponse(res, message, 401);
}

export function forbiddenResponse(res: Response, message = 'Forbidden'): Response {
  return errorResponse(res, message, 403);
}

export function validationError(res: Response, details: unknown): Response {
  return errorResponse(res, 'Validation error', 400, details);
}
