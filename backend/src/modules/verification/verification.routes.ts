import { Router } from 'express';
import { submitVerification } from './verification.controller.js';

export const verificationRouter = Router();

verificationRouter.post('/:incidentId/verify', submitVerification);
