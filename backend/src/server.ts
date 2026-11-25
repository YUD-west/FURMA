import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config/index.js';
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

// Security headers
app.use(helmet());

// Cross-origin request sharing
app.use(cors());

// Global JSON body parser with 10mb limit for base64/data submissions
app.use(express.json({ limit: '10mb' }));

// Rate limiting: 200 requests per 15 minutes per IP
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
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
    timestamp: new Date().toISOString(),
  });
});

app.use(errorHandler);

if (process.env.NODE_ENV !== 'test' && !process.argv.some(a => a.includes('test'))) {
  app.listen(config.port, () => {
    logger.info(`FURMA backend service running on port ${config.port}`);
  });
}

export default app;
