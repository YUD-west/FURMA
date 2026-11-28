import express, { Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import zlib from 'zlib';
import { config, resolveDatabaseConfig } from './config/index.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { waterPointsRouter } from './modules/water-points/water-points.routes.js';
import { incidentsRouter } from './modules/incidents/incidents.routes.js';
import { repairsRouter } from './modules/repairs/repairs.routes.js';
import { verificationRouter } from './modules/verification/verification.routes.js';
import { fundingRouter } from './modules/funding/funding.routes.js';
import { geographyRouter } from './modules/geography/geography.routes.js';

const app = express();

// Vercel serverless request URL normalization
// When Vercel rewrites requests matching `/(.*)` to `/api`, Vercel edge sets `x-matched-path`
// with the client's original request path. Restore req.url so Express routes match correctly.
app.use((req, res, next) => {
  const matchedPath = req.headers['x-matched-path'] as string | undefined;
  if (matchedPath && matchedPath !== '/api' && matchedPath !== '/api/index') {
    const rawUrl = req.url || '';
    const queryIdx = rawUrl.indexOf('?');
    const queryString = queryIdx !== -1 ? rawUrl.substring(queryIdx) : '';
    req.url = matchedPath.includes('?') ? matchedPath : `${matchedPath}${queryString}`;
  } else if (req.url?.startsWith('/api/index')) {
    req.url = req.url.replace('/api/index', '') || '/';
  }
  next();
});

// Security headers with Helmet
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Strict, explicit CORS allowlist
const explicitAllowedOrigins = new Set<string>([
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:4000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
  'capacitor://localhost',
  'https://furma.et',
]);

// Dynamically add explicitly configured production frontend origin(s)
if (process.env.FRONTEND_URL) {
  process.env.FRONTEND_URL.split(',').forEach((url) => {
    const trimmed = url.trim().replace(/\/$/, '');
    if (trimmed) explicitAllowedOrigins.add(trimmed);
  });
}

if (process.env.ADDITIONAL_ALLOWED_ORIGINS) {
  process.env.ADDITIONAL_ALLOWED_ORIGINS.split(',').forEach((url) => {
    const trimmed = url.trim().replace(/\/$/, '');
    if (trimmed) explicitAllowedOrigins.add(trimmed);
  });
}

app.use(
  cors({
    origin: (origin, callback) => {
      // 1. Allow non-browser requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) {
        return callback(null, true);
      }

      // 2. Strict allowlist matching for configured production and development domains
      if (explicitAllowedOrigins.has(origin)) {
        return callback(null, true);
      }

      // 3. Optional preview branches: only in non-production environments when explicitly enabled
      const isProd = process.env.NODE_ENV === 'production';
      const allowPreviews = process.env.ALLOW_VERCEL_PREVIEWS === 'true';
      if (!isProd && allowPreviews && /^https:\/\/.*\.vercel\.app$/.test(origin)) {
        return callback(null, true);
      }

      // 4. Strict rejection for all unauthorized origins (without crashing the backend)
      logger.warn(`[CORS] Blocked unauthorized request from origin: ${origin}`);
      return callback(null, false);
    },
    credentials: true,
    optionsSuccessStatus: 204,
  })
);

// Global JSON body parser with 10mb limit for base64/media submissions
app.use(express.json({ limit: '10mb' }));

// Native high-performance response compression middleware (>1KB payloads)
app.use((req, res, next) => {
  const acceptEncoding = (req.headers['accept-encoding'] as string) || '';
  if (!acceptEncoding.includes('gzip')) {
    return next();
  }

  const originalSend = res.send;
  res.send = function (body: any): Response {
    if (typeof body === 'string' || Buffer.isBuffer(body)) {
      const buffer = Buffer.isBuffer(body) ? body : Buffer.from(body, 'utf-8');
      if (buffer.length > 1024) {
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.removeHeader('Content-Length');
        const compressed = zlib.gzipSync(buffer);
        return originalSend.call(this, compressed);
      }
    }
    return originalSend.call(this, body);
  };
  next();
});

// Rate limiting: 200 requests per 15 minutes per IP, bypassed in test mode
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test' || process.argv.some((a) => a.includes('test')),
  message: { error: 'Too many requests from this IP, please try again after 15 minutes' },
});
app.use(globalLimiter);

// API Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/water-points', waterPointsRouter);
app.use('/api/v1/incidents', incidentsRouter);
app.use('/api/v1/repairs', repairsRouter);
app.use('/api/v1/verification', verificationRouter);
app.use('/api/v1/funding', fundingRouter);
app.use('/api/v1/geo', geographyRouter);

// Root status & API discovery endpoints
app.get(['/', '/api'], (req, res) => {
  const db = resolveDatabaseConfig();
  res.json({
    status: 'ok',
    service: 'FURMA Backend API',
    version: '1.0.0',
    environment: process.env.VERCEL ? 'Vercel Serverless' : (process.env.NODE_ENV || 'development'),
    database: db.isPostgres
      ? (db.isNeon ? 'Neon PostgreSQL (Prisma Pooled)' : 'PostgreSQL (Prisma Pooled)')
      : 'SQLite (Persistent Prisma)',
    pooler: db.isPooled ? 'PgBouncer / Transaction Pooled' : (db.isPostgres ? 'Direct' : 'N/A'),
    documentation: '/api/v1',
    health: '/health',
    timestamp: new Date().toISOString(),
  });
});

// Service Health check
app.get('/health', (req, res) => {
  const db = resolveDatabaseConfig();
  res.json({
    status: 'ok',
    service: 'FURMA Backend API',
    version: '1.0.0',
    environment: process.env.VERCEL ? 'Vercel Serverless' : (process.env.NODE_ENV || 'development'),
    database: db.isPostgres
      ? (db.isNeon ? 'Neon PostgreSQL (Prisma Pooled)' : 'PostgreSQL (Prisma Pooled)')
      : 'SQLite (Persistent Prisma)',
    timestamp: new Date().toISOString(),
  });
});

app.use(errorHandler);

export async function startServer() {
  return app.listen(config.port, () => {
    logger.info(`FURMA backend service running on port ${config.port}`);
  });
}

// Only start standalone HTTP listener when executed directly (never in Vercel Serverless or test runner)
const isServerless =
  !!process.env.VERCEL ||
  !!process.env.VERCEL_ENV ||
  !!process.env.NOW_REGION ||
  !!process.env.AWS_LAMBDA_FUNCTION_NAME ||
  !!process.env.LAMBDA_TASK_ROOT;
const isTest = process.env.NODE_ENV === 'test' || process.argv.some((a) => a.includes('test'));

if (!isServerless && !isTest) {
  startServer().catch((err) => {
    logger.error('Failed to start server:', err);
  });
}

export default app;
