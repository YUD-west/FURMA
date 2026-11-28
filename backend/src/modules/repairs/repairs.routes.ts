import { Router } from 'express';
import { submitRepairClaim } from './repairs.controller.js';
import { authenticateJwt, requireRole } from '../../middleware/auth.js';

export const repairsRouter = Router();

repairsRouter.post('/', authenticateJwt, requireRole(['TECHNICIAN', 'ADMIN']), submitRepairClaim);
