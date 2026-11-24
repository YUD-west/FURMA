import { Router } from 'express';
import { submitRepairClaim } from './repairs.controller.js';

export const repairsRouter = Router();

repairsRouter.post('/', submitRepairClaim);
