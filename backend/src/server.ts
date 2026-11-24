import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { waterPointsRouter } from './modules/water-points/water-points.routes.js';
import { incidentsRouter } from './modules/incidents/incidents.routes.js';
import { repairsRouter } from './modules/repairs/repairs.routes.js';
import { verificationRouter } from './modules/verification/verification.routes.js';
import { fundingRouter } from './modules/funding/funding.routes.js';

const app = express();

app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/water-points', waterPointsRouter);
app.use('/api/v1/incidents', incidentsRouter);
app.use('/api/v1/repairs', repairsRouter);
app.use('/api/v1/verification', verificationRouter);
app.use('/api/v1/funding', fundingRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'FURMA Backend API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.use(errorHandler);

app.listen(config.port, () => {
  logger.info(`FURMA backend service listening on port ${config.port}`);
});

export default app;
