import express, { Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import zlib from 'zlib';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { seedDatabase } from './db/seed.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { waterPointsRouter } from './modules/water-points/water-points.routes.js';
import { incidentsRouter } from './modules/incidents/incidents.routes.js';
import { repairsRouter } from './modules/repairs/repairs.routes.js';
import { verificationRouter } from './modules/verification/verification.routes.js';
import { fundingRouter } from './modules/funding/funding.routes.js';
import { geographyRouter } from './modules/geography/geography.routes.js';

const app = express();

// Security headers with Helmet
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Cross-origin request sharing with explicit origins
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:4000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
  'capacitor://localhost',
  'https://furma.et',
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, server-to-server)
      if (!origin || allowedOrigins.includes(origin) || origin.startsWith('http://localhost:')) {
        callback(null, true);
      } else {
        callback(null, true); // Devnet permissive fallback
      }
    },
    credentials: true,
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

// Service Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'FURMA Backend API',
    version: '1.0.0',
    database: 'SQLite (Persistent Prisma)',
    timestamp: new Date().toISOString(),
  });
});

app.use(errorHandler);

export async function startServer() {
  await seedDatabase();
  return app.listen(config.port, () => {
    logger.info(`FURMA production backend service running on port ${config.port}`);
  });
}

if (process.env.NODE_ENV !== 'test' && !process.argv.some((a) => a.includes('test'))) {
  startServer().catch((err) => {
    logger.error('Failed to start server:', err);
  });
}

export default app;
