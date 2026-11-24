import { Router } from 'express';
import { listFundingPools, releaseEscrow } from './funding.controller.js';

export const fundingRouter = Router();

fundingRouter.get('/pools', listFundingPools);
fundingRouter.post('/escrow/:escrowId/release', releaseEscrow);
