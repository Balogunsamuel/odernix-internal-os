import winston from 'winston';
import path from 'path';

const isProduction = process.env.NODE_ENV === 'production';
const logLevel = process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug');

// Custom format for console output (development)
const devFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} ${level}: ${message}${metaStr}`;
  })
);

// Structured format for production (JSON)
const prodFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Create logs directory path (relative to CWD)
const logsDir = path.resolve(process.cwd(), 'logs');

// File transports (only in production to avoid file system issues in dev)
const fileTransports = isProduction ? [
  new winston.transports.File({
    filename: path.join(logsDir, 'error.log'),
    level: 'error',
    maxsize: 5242880, // 5MB
    maxFiles: 10,
  }),
  new winston.transports.File({
    filename: path.join(logsDir, 'combined.log'),
    maxsize: 5242880, // 5MB
    maxFiles: 20,
  }),
] : [];

export const logger = winston.createLogger({
  level: logLevel,
  format: prodFormat,
  defaultMeta: { service: 'odernix-api' },
  transports: [
    ...fileTransports,
    new winston.transports.Console({
      format: isProduction ? prodFormat : devFormat,
    }),
  ],
});

// Helper functions for structured logging
export function logRequest(method: string, url: string, statusCode: number, duration: number, userId?: string) {
  logger.info('HTTP Request', {
    method,
    url,
    statusCode,
    duration: `${duration}ms`,
    userId,
  });
}

export function logError(error: Error, context?: Record<string, unknown>) {
  logger.error(error.message, {
    stack: error.stack,
    ...context,
  });
}

export function logAudit(action: string, userId: string, details: Record<string, unknown>) {
  logger.info('Audit', {
    action,
    userId,
    ...details,
  });
}
