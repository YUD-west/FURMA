import { Router } from 'express';
import { submitVerification } from './verification.controller.js';
import { authenticateJwt, requireRole } from '../../middleware/auth.js';

export const verificationRouter = Router();

verificationRouter.post('/:incidentId/verify', authenticateJwt, requireRole(['VERIFIER', 'ADMIN']), submitVerification);
