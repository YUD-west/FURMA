import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger } from '../utils/logger.js';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  // 1. Zod Validation Errors
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation Error',
      details: err.format(),
      timestamp: new Date().toISOString(),
    });
  }

  // 2. Prisma Database Errors
  if (err?.code === 'P2002') {
    const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : err.meta?.target || 'record';
    return res.status(409).json({
      error: 'Conflict Error',
      message: `A record with this ${target} already exists.`,
      timestamp: new Date().toISOString(),
    });
  }

  if (err?.code === 'P2025') {
    return res.status(404).json({
      error: 'Not Found',
      message: err.meta?.cause || 'The requested record was not found in the database.',
      timestamp: new Date().toISOString(),
    });
  }

  if (err?.code === 'P2003') {
    return res.status(400).json({
      error: 'Foreign Key Violation',
      message: 'The operation references an invalid or non-existent entity.',
      timestamp: new Date().toISOString(),
    });
  }

  // 3. General & Unhandled Exceptions
  logger.error('Unhandled API Exception:', err);
  const status = typeof err.status === 'number' ? err.status : 500;
  const message = err.message && status !== 500 ? err.message : 'Internal Server Error';

  return res.status(status).json({
    error: message,
    timestamp: new Date().toISOString(),
  });
};
