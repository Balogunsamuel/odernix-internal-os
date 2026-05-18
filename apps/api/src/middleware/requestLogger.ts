import type { Request, Response, NextFunction } from 'express';
import { logger } from '../lib/logger.js';
import type { AuthRequest } from './auth.js';

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();

  // Log when response finishes
  res.on('finish', () => {
    const duration = Date.now() - start;
    const authReq = req as AuthRequest;

    // Skip logging for health checks and static files
    if (req.originalUrl === '/health' || req.originalUrl.startsWith('/uploads/')) {
      return;
    }

    const logData = {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      userId: authReq.user?.userId || 'anonymous',
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.get('user-agent')?.substring(0, 100),
    };

    // Use different log levels based on status code
    if (res.statusCode >= 500) {
      logger.error('Request failed', logData);
    } else if (res.statusCode >= 400) {
      logger.warn('Request error', logData);
    } else {
      logger.info('Request completed', logData);
    }
  });

  next();
}
