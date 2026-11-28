#!/usr/bin/env node
import dotenv from 'dotenv';
import { execSync } from 'child_process';
import { URL } from 'url';

dotenv.config();

// Direct connection (required for schema migrations and DDL)
const directUrl =
  process.env.DIRECT_URL ||
  process.env.FURMA_POSTGRES_URL_NON_POOLING ||
  process.env.FURMA_POSTGRES_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.POSTGRES_URL;

// Runtime connection (fallback)
const databaseUrl =
  process.env.DATABASE_URL ||
  process.env.FURMA_POSTGRES_URL_POOLING ||
  process.env.FURMA_POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL_POOLING ||
  process.env.POSTGRES_URL ||
  directUrl ||
  'file:./dev.db';

const targetUrl = directUrl || databaseUrl;
const isPostgres = targetUrl.startsWith('postgres://') || targetUrl.startsWith('postgresql://');
const schemaPath = isPostgres ? 'prisma/schema.prisma' : 'prisma/schema.sqlite.prisma';

console.log('\n======================================================');
console.log('🔄 FURMA PRISMA DATABASE SCHEMA SYNCHRONIZATION');
console.log('======================================================');
console.log(`Target Engine : ${isPostgres ? 'PostgreSQL (Neon / Managed)' : 'SQLite'}`);
console.log(`Schema File   : ${schemaPath}`);

// Mask connection string credentials for safe logging
try {
  if (isPostgres) {
    const parsed = new URL(targetUrl);
    console.log(`Host          : ${parsed.hostname}`);
    console.log(`Database      : ${parsed.pathname.replace(/^\//, '')}`);
    console.log(`User          : ${parsed.username}`);
  } else {
    console.log(`Database File : ${targetUrl}`);
  }
} catch {
  console.log('Database URL  : [Configured]');
}

const env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  DIRECT_URL: directUrl || databaseUrl,
};

console.log('\nExecuting: npx prisma db push --schema=' + schemaPath);
try {
  execSync(`npx prisma db push --schema=${schemaPath}`, {
    stdio: 'inherit',
    env,
  });
  console.log('\nGenerating Prisma Client...');
  execSync(`npx prisma generate --schema=${schemaPath}`, {
    stdio: 'inherit',
    env,
  });
  console.log('\n✅ Database schema synchronized and Prisma client generated successfully!\n');
} catch (err) {
  console.error('\n❌ Database push failed:', err.message);
  process.exit(1);
}
