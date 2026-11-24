import { Router } from 'express';
import { submitRepairClaim } from './repairs.controller.js';
import { authenticateJwt } from '../../middleware/auth.js';

export const repairsRouter = Router();

repairsRouter.post('/', authenticateJwt, submitRepairClaim);
