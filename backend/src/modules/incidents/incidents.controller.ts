import { Request, Response } from 'express';

export const listIncidents = async (req: Request, res: Response) => {
  return res.json({
    data: [
      {
        id: 'inc-101',
        ticketNumber: 'FURMA-2026-001',
        waterPointId: 'wp-am-01',
        status: 'REPAIR_CLAIMED',
        description: 'Pump handle snapped and cylinder seal leaking.',
        breakageCategory: 'PUMP_FAILURE',
        evidenceMediaUrls: ['/assets/evidence/broken-handle.jpg'],
        corroborationCount: 5,
        responsibleInstitution: 'Ambo Water & Energy Bureau',
        assignedTechnician: 'Desta Alemayehu',
        createdAt: new Date().toISOString(),
      },
    ],
  });
};

export const reportIncident = async (req: Request, res: Response) => {
  const { waterPointId, description, breakageCategory, evidenceMediaUrls } = req.body;
  return res.status(201).json({
    message: 'Incident reported successfully',
    incident: {
      id: `inc-${Date.now()}`,
      ticketNumber: `FURMA-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      waterPointId,
      status: 'REPORTED',
      description,
      breakageCategory,
      evidenceMediaUrls,
      createdAt: new Date().toISOString(),
    },
  });
};

export const corroborateIncident = async (req: Request, res: Response) => {
  const { id } = req.params;
  return res.json({
    message: `Corroboration logged for incident ${id}`,
    corroborationCount: 6,
  });
};

export const acceptResponsibility = async (req: Request, res: Response) => {
  const { id } = req.params;
  return res.json({
    message: `Responsibility accepted for incident ${id}`,
    status: 'ACCEPTED',
  });
};

export const assignTechnician = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { technicianId } = req.body;
  return res.json({
    message: `Technician ${technicianId} assigned to incident ${id}`,
    status: 'ASSIGNED',
  });
};
