import { Router } from 'express';
import { listWaterPoints, createWaterPoint } from './water-points.controller.js';
import { authenticateJwt, requireRole } from '../../middleware/auth.js';

export const waterPointsRouter = Router();

waterPointsRouter.get('/', listWaterPoints);
waterPointsRouter.post('/', authenticateJwt, requireRole(['INSTITUTION', 'ADMIN']), createWaterPoint);

