import { Router } from 'express';
import { listWaterPoints, createWaterPoint } from './water-points.controller.js';

export const waterPointsRouter = Router();

waterPointsRouter.get('/', listWaterPoints);
waterPointsRouter.post('/', createWaterPoint);
