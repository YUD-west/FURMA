import { Router } from 'express';
import {
  listIncidents,
  getIncidentById,
  reportIncident,
  corroborateIncident,
  acceptResponsibility,
  assignTechnician,
  disputeIncident,
} from './incidents.controller.js';
import { authenticateJwt, requireRole } from '../../middleware/auth.js';

export const incidentsRouter = Router();

incidentsRouter.get('/', listIncidents);
incidentsRouter.get('/:id', getIncidentById);
incidentsRouter.post('/', authenticateJwt, reportIncident);
incidentsRouter.post('/:id/corroborate', authenticateJwt, corroborateIncident);
incidentsRouter.post('/:id/dispute', authenticateJwt, disputeIncident);
incidentsRouter.patch('/:id/accept', authenticateJwt, requireRole(['INSTITUTION', 'ADMIN']), acceptResponsibility);
incidentsRouter.patch('/:id/assign', authenticateJwt, requireRole(['INSTITUTION', 'ADMIN']), assignTechnician);
