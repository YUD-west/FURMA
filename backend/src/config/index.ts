import dotenv from 'dotenv';
dotenv.config();

if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
  throw new Error('CRITICAL SECURITY ERROR: JWT_SECRET must be explicitly set in production environment.');
}

export interface DatabaseConfig {
  databaseUrl: string;
  directUrl?: string;
  isPostgres: boolean;
  isNeon: boolean;
  isPooled: boolean;
}

/**
 * Normalizes connection URLs for Neon and PostgreSQL, ensuring proper
 * PgBouncer pooling parameters, SSL requirements, and serverless concurrency limits.
 */
export function normalizePostgresUrl(rawUrl: string, isPooledHint = false): { url: string; isNeon: boolean; isPooled: boolean } {
  const isPostgres = rawUrl.startsWith('postgres://') || rawUrl.startsWith('postgresql://');
  if (!isPostgres) {
    return { url: rawUrl, isNeon: false, isPooled: false };
  }

  try {
    const parsed = new URL(rawUrl);
    const isNeon = parsed.hostname.includes('.neon.tech') || !!process.env.FURMA_NEON_BASE_URL;
    const isPoolerHost = parsed.hostname.includes('-pooler.') || parsed.searchParams.has('pgbouncer');
    const isPooled = isPooledHint || isPoolerHost;

    if (isPooled) {
      if (!parsed.searchParams.has('pgbouncer')) {
        parsed.searchParams.set('pgbouncer', 'true');
      }
      // Set connection_limit=1 on serverless lambdas (e.g. Vercel) if not explicitly set
      if ((process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) && !parsed.searchParams.has('connection_limit')) {
        parsed.searchParams.set('connection_limit', '1');
      }
    }

    if (isNeon && !parsed.searchParams.has('sslmode')) {
      parsed.searchParams.set('sslmode', 'require');
    }

    return { url: parsed.toString(), isNeon, isPooled };
  } catch {
    return {
      url: rawUrl,
      isNeon: rawUrl.includes('.neon.tech'),
      isPooled: rawUrl.includes('-pooler.') || rawUrl.includes('pgbouncer=true'),
    };
  }
}

/**
 * Resolves the appropriate database URLs, seamlessly supporting:
 * - Vercel Neon Postgres integration (variables prefixed with FURMA_)
 * - Standard Neon / PostgreSQL variables
 * - Local SQLite fallback for offline development & tests
 */
export function resolveDatabaseConfig(): DatabaseConfig {
  // Direct / unpooled connection URL (for schema migrations & pushes)
  const rawDirect =
    process.env.DIRECT_URL ||
    process.env.FURMA_POSTGRES_URL_NON_POOLING ||
    process.env.FURMA_POSTGRES_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.POSTGRES_URL;

  // Check if only direct URL is provided or if explicit pooling variables are present
  const isDirectOnly = !process.env.DATABASE_URL &&
    !process.env.FURMA_POSTGRES_URL_POOLING &&
    !process.env.FURMA_POSTGRES_PRISMA_URL &&
    !process.env.POSTGRES_URL_POOLING &&
    !process.env.POSTGRES_PRISMA_URL;

  const isServerless = !!process.env.VERCEL || !!process.env.AWS_LAMBDA_FUNCTION_NAME;
  const unconfiguredPostgres = 'postgresql://unconfigured:unconfigured@localhost:5432/unconfigured';

  const rawRuntime =
    process.env.DATABASE_URL ||
    process.env.FURMA_POSTGRES_URL_POOLING ||
    process.env.FURMA_POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_POOLING ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.FURMA_POSTGRES_URL ||
    process.env.POSTGRES_URL ||
    (isServerless ? unconfiguredPostgres : 'file:./dev.db');

  const isPooledHint = !isDirectOnly && (
    !!process.env.FURMA_POSTGRES_URL_POOLING ||
    !!process.env.FURMA_POSTGRES_PRISMA_URL ||
    !!process.env.POSTGRES_URL_POOLING ||
    !!process.env.POSTGRES_PRISMA_URL
  );

  const { url: databaseUrl, isNeon, isPooled } = normalizePostgresUrl(rawRuntime, isPooledHint);
  const directUrl = rawDirect ? normalizePostgresUrl(rawDirect, false).url : undefined;
  const isPostgres = databaseUrl.startsWith('postgres://') || databaseUrl.startsWith('postgresql://');

  // Synchronize process.env for Prisma CLI or subshell child processes
  if (isPostgres) {
    if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith('file:')) {
      process.env.DATABASE_URL = databaseUrl;
    }
    if (!process.env.DIRECT_URL && directUrl) {
      process.env.DIRECT_URL = directUrl;
    }
  }

  return {
    databaseUrl,
    directUrl,
    isPostgres,
    isNeon,
    isPooled,
  };
}

export function isDatabaseConfigured(): boolean {
  const db = resolveDatabaseConfig();
  if (!db.databaseUrl) return false;
  if (db.databaseUrl.includes('unconfigured:unconfigured@localhost')) return false;
  if (db.databaseUrl.includes('localhost') && (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME)) return false;
  return true;
}

const dbConfig = resolveDatabaseConfig();

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  jwtSecret: process.env.JWT_SECRET || 'furma_production_hardened_secret_key_2026_safe',
  solanaRpcUrl: process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
  solanaProgramId: process.env.SOLANA_PROGRAM_ID || 'FuRMA111111111111111111111111111111111111111',
  databaseUrl: dbConfig.databaseUrl,
  directUrl: dbConfig.directUrl,
  isPostgres: dbConfig.isPostgres,
  isNeon: dbConfig.isNeon,
  isPooled: dbConfig.isPooled,
};
