import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

export const prisma = new PrismaClient();

// Configure SQLite for blazing-fast in-memory caching, memory-mapped I/O, and WAL durability
if (process.env.DATABASE_URL?.startsWith('file:') || !process.env.DATABASE_URL) {
  prisma.$queryRawUnsafe('PRAGMA journal_mode = WAL;')
    .then(() => prisma.$queryRawUnsafe('PRAGMA synchronous = NORMAL;'))
    .then(() => prisma.$queryRawUnsafe('PRAGMA temp_store = MEMORY;'))
    .then(() => prisma.$queryRawUnsafe('PRAGMA cache_size = -64000;')) // 64MB page cache in RAM
    .then(() => prisma.$queryRawUnsafe('PRAGMA mmap_size = 268435456;')) // 256MB memory-mapped file access
    .then(() => prisma.$queryRawUnsafe('PRAGMA busy_timeout = 5000;'))
    .then(() => prisma.$queryRawUnsafe('PRAGMA foreign_keys = ON;'))
    .then(() => {
      logger.info('SQLite performance pragmas applied: WAL, NORMAL sync, MEMORY temp_store, 64MB cache, 256MB mmap.');
    })
    .catch((err) => {
      logger.warn('Note: SQLite pragmas skipped or non-sqlite driver in use:', err?.message || err);
    });
}
