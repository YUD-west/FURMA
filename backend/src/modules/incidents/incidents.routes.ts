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
import { authenticateJwt } from '../../middleware/auth.js';

export const incidentsRouter = Router();

incidentsRouter.get('/', listIncidents);
incidentsRouter.get('/:id', getIncidentById);
incidentsRouter.post('/', authenticateJwt, reportIncident);
incidentsRouter.post('/:id/corroborate', authenticateJwt, corroborateIncident);
incidentsRouter.post('/:id/dispute', authenticateJwt, disputeIncident);
incidentsRouter.patch('/:id/accept', authenticateJwt, acceptResponsibility);
incidentsRouter.patch('/:id/assign', authenticateJwt, assignTechnician);
