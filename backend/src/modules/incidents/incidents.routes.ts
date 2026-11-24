import { Router } from 'express';
import {
  listIncidents,
  reportIncident,
  corroborateIncident,
  acceptResponsibility,
  assignTechnician,
} from './incidents.controller.js';

export const incidentsRouter = Router();

incidentsRouter.get('/', listIncidents);
incidentsRouter.post('/', reportIncident);
incidentsRouter.post('/:id/corroborate', corroborateIncident);
incidentsRouter.patch('/:id/accept', acceptResponsibility);
incidentsRouter.patch('/:id/assign', assignTechnician);
