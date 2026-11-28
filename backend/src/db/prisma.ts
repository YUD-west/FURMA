import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';
import { resolveDatabaseConfig } from '../config/index.js';

// Serverless singleton pattern: reuse client across warm serverless lambda invocations
// Prevents connection pool exhaustion in Vercel Serverless / Neon PostgreSQL
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

let internalClient: PrismaClient | undefined;

function getPrismaClient(): PrismaClient {
  if (!internalClient) {
    const dbConfig = resolveDatabaseConfig();
    internalClient = new PrismaClient({
      datasources: {
        db: {
          url: dbConfig.databaseUrl,
        },
      },
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });

    // Optional SQLite foreign_keys support if running local SQLite fallback
    const isServerless = !!process.env.VERCEL || !!process.env.AWS_LAMBDA_FUNCTION_NAME;
    if (!isServerless && !dbConfig.isPostgres && dbConfig.databaseUrl.startsWith('file:')) {
      internalClient
        .$queryRawUnsafe('PRAGMA foreign_keys = ON;')
        .catch((err: any) => {
          logger.warn('SQLite pragma foreign_keys notice:', err?.message || err);
        });
    }
  }
  return internalClient;
}

// Export a Proxy that lazily initializes PrismaClient on first database query
// This guarantees that module imports and health-check endpoints never crash even if database credentials are not yet configured
export const prisma =
  globalForPrisma.prisma ??
  new Proxy({} as PrismaClient, {
    get(target, prop, receiver) {
      const client = getPrismaClient();
      const value = Reflect.get(client, prop, receiver);
      if (typeof value === 'function') {
        return value.bind(client);
      }
      return value;
    },
  });

globalForPrisma.prisma = prisma;
