import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';
import { resolveDatabaseConfig } from '../config/index.js';

const dbConfig = resolveDatabaseConfig();

// Serverless singleton pattern: reuse client across warm serverless lambda invocations
// Prevents connection pool exhaustion in Vercel Serverless / Neon PostgreSQL
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: dbConfig.databaseUrl,
      },
    },
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

// Ensure global singleton persists across warm serverless invocations in both development and production
globalForPrisma.prisma = prisma;

// Optional SQLite foreign_keys support if running local SQLite fallback
const isServerless = !!process.env.VERCEL || !!process.env.AWS_LAMBDA_FUNCTION_NAME;
if (!isServerless && !dbConfig.isPostgres && dbConfig.databaseUrl.startsWith('file:')) {
  prisma
    .$queryRawUnsafe('PRAGMA foreign_keys = ON;')
    .catch((err: any) => {
      logger.warn('SQLite pragma foreign_keys notice:', err?.message || err);
    });
}
