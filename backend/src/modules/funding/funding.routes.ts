import { Router } from 'express';
import { listFundingPools, releaseEscrow } from './funding.controller.js';
import { authenticateJwt, requireRole } from '../../middleware/auth.js';

export const fundingRouter = Router();

fundingRouter.get('/pools', listFundingPools);
fundingRouter.post('/escrow/:escrowId/release', authenticateJwt, requireRole(['FUNDER', 'ADMIN']), releaseEscrow);
