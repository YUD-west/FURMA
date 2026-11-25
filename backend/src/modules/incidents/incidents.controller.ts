import { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../../middleware/auth.js';

export interface StoredIncident {
  id: string;
  ticketNumber: string;
  waterPointId: string;
  waterPointCode: string;
  waterPointName: string;
  reporterId: string;
  reporterName: string;
  institutionId?: string;
  institutionName?: string;
  assignedTechId?: string;
  assignedTechName?: string;
  status:
    | 'REPORTED'
    | 'CORROBORATING'
    | 'ACCEPTED'
    | 'ASSIGNED'
    | 'REPAIR_CLAIMED'
    | 'UNDER_VERIFICATION'
    | 'VERIFIED'
    | 'DISPUTED'
    | 'CLOSED';
  description: string;
  breakageCategory: string;
  evidenceMediaUrls: string[];
  corroborations: { userId: string; userName: string; notes?: string; createdAt: string }[];
  repairEvidence?: {
    workDescription: string;
    partsReplaced: string[];
    evidenceMediaUrls: string[];
    evidenceHashSha256: string;
    completedAt: string;
  };
  verification?: {
    verifierId: string;
    verifierName: string;
    isRestored: boolean;
    waterFlowVideoUrl: string;
    flowRateLitersPerMin?: number;
    verifierCoordinates: { lat: number; lng: number };
    notes?: string;
    verifiedAt: string;
  };
  auditLog: { action: string; actor: string; timestamp: string; details?: string }[];
  createdAt: string;
  updatedAt: string;
}

// In-memory persistent incident registry with realistic seed data
export const incidentDatabase: StoredIncident[] = [
  {
    id: 'inc-ambo-001',
    ticketNumber: 'FURMA-2026-001',
    waterPointId: 'wp-am-01',
    waterPointCode: 'WP-ETH-AM-002',
    waterPointName: 'Ambo Kebele 02 Community Well',
    reporterId: 'usr-citizen-01',
    reporterName: 'Chala Dibaba',
    institutionId: 'usr-institution-01',
    institutionName: 'Ambo Water & Energy Bureau',
    assignedTechId: 'usr-tech-01',
    assignedTechName: 'Desta Alemayehu (Certified Pump Tech)',
    status: 'REPAIR_CLAIMED',
    description: 'Pump handle snapped and cylinder seal leaking. 1,200 residents relying on shallow creek.',
    breakageCategory: 'PUMP_FAILURE',
    evidenceMediaUrls: ['/assets/evidence/broken-handle.jpg'],
    corroborations: [
      { userId: 'usr-cit-02', userName: 'Almaz Bekele', createdAt: new Date(Date.now() - 86400000).toISOString() },
      { userId: 'usr-cit-03', userName: 'Tolosa Geda', createdAt: new Date(Date.now() - 80000000).toISOString() },
      { userId: 'usr-cit-04', userName: 'Girma Wondimu', createdAt: new Date(Date.now() - 75000000).toISOString() },
    ],
    repairEvidence: {
      workDescription: 'Replaced leather cup seals, adjusted connecting rods, and welded reinforced steel handle.',
      partsReplaced: ['Afridev U-Seal 63.5mm', 'Fulcrum Bobbin', 'Reinforced Handle Arm'],
      evidenceMediaUrls: ['/assets/evidence/repaired-cylinder.jpg', '/assets/evidence/parts-receipt.jpg'],
      evidenceHashSha256: '9f83c605d4a6f23820d49be0d771804b778cc05ee6e76d90b1e4a8f09d73d2a7',
      completedAt: new Date(Date.now() - 3600000).toISOString(),
    },
    auditLog: [
      { action: 'REPORTED', actor: 'Chala Dibaba', timestamp: new Date(Date.now() - 172800000).toISOString(), details: 'Broken pump handle and dry borehole' },
      { action: 'CORROBORATED', actor: 'Almaz Bekele + 2 others', timestamp: new Date(Date.now() - 150000000).toISOString(), details: '3 community residents confirmed zero flow' },
      { action: 'ACCEPTED', actor: 'Ambo Water & Energy Bureau', timestamp: new Date(Date.now() - 120000000).toISOString(), details: 'Institution formally accepted responsibility with 48h SLA' },
      { action: 'ASSIGNED', actor: 'Ambo Water & Energy Bureau', timestamp: new Date(Date.now() - 90000000).toISOString(), details: 'Dispatched work order to technician Desta Alemayehu' },
      { action: 'REPAIR_CLAIMED', actor: 'Desta Alemayehu (Certified Pump Tech)', timestamp: new Date(Date.now() - 3600000).toISOString(), details: 'Technician claimed repair: replaced U-Seal and handle. Awaiting independent verification.' },
    ],
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'inc-ambo-002',
    ticketNumber: 'FURMA-2026-002',
    waterPointId: 'wp-am-02',
    waterPointCode: 'WP-ETH-AM-003',
    waterPointName: 'Ambo Senkele Spring Catchment',
    reporterId: 'usr-citizen-02',
    reporterName: 'Almaz Bekele',
    institutionId: 'usr-institution-01',
    institutionName: 'Ambo Water & Energy Bureau',
    assignedTechId: 'usr-tech-01',
    assignedTechName: 'Desta Alemayehu (Certified Pump Tech)',
    status: 'VERIFIED',
    description: 'Main distribution valve seized and pipeline coupling cracked, cutting off water supply to 850 villagers.',
    breakageCategory: 'PIPE_LEAK',
    evidenceMediaUrls: ['/assets/evidence/broken-handle.jpg'],
    corroborations: [
      { userId: 'usr-cit-01', userName: 'Chala Dibaba', createdAt: new Date(Date.now() - 240000000).toISOString() },
      { userId: 'usr-cit-03', userName: 'Tolosa Geda', createdAt: new Date(Date.now() - 230000000).toISOString() },
    ],
    repairEvidence: {
      workDescription: 'Replaced 2-inch gate valve, installed high-pressure compression coupling, and flushed sediment lines.',
      partsReplaced: ['2" Brass Gate Valve', 'HDPE Compression Coupling 63mm', 'Teflon Sealing Tape'],
      evidenceMediaUrls: ['/assets/evidence/repaired-cylinder.jpg'],
      evidenceHashSha256: 'a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0',
      completedAt: new Date(Date.now() - 86400000).toISOString(),
    },
    verification: {
      verifierId: 'usr-verifier-01',
      verifierName: 'Meron Haile (WaterWitness Independent Audit)',
      isRestored: true,
      waterFlowVideoUrl: '/assets/evidence/continuous-flow-60s.mp4',
      flowRateLitersPerMin: 15.2,
      verifierCoordinates: { lat: 8.9812, lng: 37.854 },
      notes: 'Physical restoration confirmed on-site. Continuous clear water flowing at 15.2 L/min measured via 20L calibrated bucket test. Device GPS within 6 meters.',
      verifiedAt: new Date(Date.now() - 43200000).toISOString(),
    },
    auditLog: [
      { action: 'REPORTED', actor: 'Almaz Bekele', timestamp: new Date(Date.now() - 300000000).toISOString(), details: 'Spring line dry' },
      { action: 'CORROBORATED', actor: 'Chala Dibaba + 1 other', timestamp: new Date(Date.now() - 280000000).toISOString() },
      { action: 'ACCEPTED', actor: 'Ambo Water & Energy Bureau', timestamp: new Date(Date.now() - 250000000).toISOString(), details: 'SLA committed: 72 hours' },
      { action: 'ASSIGNED', actor: 'Ambo Water & Energy Bureau', timestamp: new Date(Date.now() - 200000000).toISOString(), details: 'Assigned to Desta Alemayehu' },
      { action: 'REPAIR_CLAIMED', actor: 'Desta Alemayehu', timestamp: new Date(Date.now() - 86400000).toISOString(), details: 'Valve and coupling replaced' },
      { action: 'VERIFIED', actor: 'Meron Haile (WaterWitness)', timestamp: new Date(Date.now() - 43200000).toISOString(), details: 'RESTORED: Water flowing at 15.2 L/min. Attested on Solana Devnet.' },
    ],
    createdAt: new Date(Date.now() - 300000000).toISOString(),
    updatedAt: new Date(Date.now() - 43200000).toISOString(),
  },
  {
    id: 'inc-ambo-003',
    ticketNumber: 'FURMA-2026-003',
    waterPointId: 'wp-am-03',
    waterPointCode: 'WP-ETH-AM-004',
    waterPointName: 'Ambo Market Solar Water Kiosk',
    reporterId: 'usr-citizen-03',
    reporterName: 'Tolosa Geda',
    institutionId: 'usr-institution-01',
    institutionName: 'Ambo Water & Energy Bureau',
    assignedTechId: 'usr-tech-01',
    assignedTechName: 'Desta Alemayehu (Certified Pump Tech)',
    status: 'DISPUTED',
    description: 'Solar inverter trips constantly with fault code E-04; submersible pump fails to deliver water to market taps.',
    breakageCategory: 'ELECTRICAL',
    evidenceMediaUrls: ['/assets/evidence/broken-handle.jpg'],
    corroborations: [
      { userId: 'usr-cit-01', userName: 'Chala Dibaba', createdAt: new Date(Date.now() - 190000000).toISOString() },
    ],
    repairEvidence: {
      workDescription: 'Reset inverter circuit breaker and claimed pump restored.',
      partsReplaced: ['Inverter 20A DC Breaker'],
      evidenceMediaUrls: ['/assets/evidence/repaired-cylinder.jpg'],
      evidenceHashSha256: 'b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef01',
      completedAt: new Date(Date.now() - 50000000).toISOString(),
    },
    verification: {
      verifierId: 'usr-verifier-01',
      verifierName: 'Meron Haile (WaterWitness Independent Audit)',
      isRestored: false,
      waterFlowVideoUrl: '',
      flowRateLitersPerMin: 0,
      verifierCoordinates: { lat: 8.983, lng: 37.856 },
      notes: 'REPAIR REJECTED / DISPUTED: Inverter trips immediately under load and pump motor draws zero water (0.0 L/min). Water is NOT flowing. Work order returned for complete pump inspection. Escrow locked.',
      verifiedAt: new Date(Date.now() - 18000000).toISOString(),
    },
    auditLog: [
      { action: 'REPORTED', actor: 'Tolosa Geda', timestamp: new Date(Date.now() - 200000000).toISOString(), details: 'Market water kiosk dry' },
      { action: 'CORROBORATED', actor: 'Chala Dibaba', timestamp: new Date(Date.now() - 190000000).toISOString() },
      { action: 'ACCEPTED', actor: 'Ambo Water & Energy Bureau', timestamp: new Date(Date.now() - 170000000).toISOString() },
      { action: 'ASSIGNED', actor: 'Ambo Water & Energy Bureau', timestamp: new Date(Date.now() - 120000000).toISOString(), details: 'Assigned to Desta Alemayehu' },
      { action: 'REPAIR_CLAIMED', actor: 'Desta Alemayehu', timestamp: new Date(Date.now() - 50000000).toISOString(), details: 'Claimed breaker reset' },
      { action: 'DISPUTED', actor: 'Meron Haile (WaterWitness)', timestamp: new Date(Date.now() - 18000000).toISOString(), details: 'REPAIR REJECTED: Inverter trips under load, 0 L/min flow. Water is NOT flowing. Funds locked.' },
    ],
    createdAt: new Date(Date.now() - 200000000).toISOString(),
    updatedAt: new Date(Date.now() - 18000000).toISOString(),
  },
];

const reportIncidentSchema = z.object({
  waterPointId: z.string().min(1, 'Water point ID is required'),
  waterPointCode: z.string().optional(),
  waterPointName: z.string().optional(),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  breakageCategory: z.enum(['PUMP_FAILURE', 'PIPE_LEAK', 'CONTAMINATION', 'ELECTRICAL', 'STRUCTURAL']).default('PUMP_FAILURE'),
  evidenceMediaUrls: z.array(z.string()).default([]),
});

export const listIncidents = async (req: AuthenticatedRequest, res: Response) => {
  const { status, waterPointId } = req.query;
  let results = [...incidentDatabase];

  if (status) {
    results = results.filter((inc) => inc.status === status);
  }
  if (waterPointId) {
    results = results.filter((inc) => inc.waterPointId === waterPointId);
  }

  return res.json({ data: results, count: results.length });
};

export const getIncidentById = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const incident = incidentDatabase.find((inc) => inc.id === id || inc.ticketNumber === id);
  if (!incident) {
    return res.status(404).json({ error: `Incident not found with ID ${id}` });
  }
  return res.json({ data: incident });
};

export const reportIncident = async (req: AuthenticatedRequest, res: Response) => {
  const parseResult = reportIncidentSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: 'Validation Error', details: parseResult.error.format() });
  }

  const { waterPointId, waterPointCode, waterPointName, description, breakageCategory, evidenceMediaUrls } = parseResult.data;
  const reporterId = req.user?.id || 'usr-citizen-01';
  const reporterName = req.user?.email || 'Community Resident';

  const newIncident: StoredIncident = {
    id: `inc-${Date.now()}`,
    ticketNumber: `FURMA-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
    waterPointId,
    waterPointCode: waterPointCode || 'WP-UNKNOWN',
    waterPointName: waterPointName || 'Community Water Point',
    reporterId,
    reporterName,
    status: 'REPORTED',
    description,
    breakageCategory,
    evidenceMediaUrls,
    corroborations: [],
    auditLog: [
      {
        action: 'REPORTED',
        actor: reporterName,
        timestamp: new Date().toISOString(),
        details: `Incident reported: ${description}`,
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  incidentDatabase.unshift(newIncident);
  return res.status(201).json({ message: 'Incident reported successfully', data: newIncident });
};

export const corroborateIncident = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const incident = incidentDatabase.find((inc) => inc.id === id || inc.ticketNumber === id);
  if (!incident) {
    return res.status(404).json({ error: `Incident not found with ID ${id}` });
  }

  const userId = req.user?.id || `usr-cit-${Date.now()}`;
  const userName = req.user?.email || 'Neighboring Resident';

  // Prevent duplicate corroborations from the same user
  const alreadyCorroborated = incident.corroborations.some((c) => c.userId === userId);
  if (alreadyCorroborated) {
    return res.status(409).json({ error: 'You have already corroborated this incident report' });
  }

  incident.corroborations.push({
    userId,
    userName,
    notes: req.body.notes,
    createdAt: new Date().toISOString(),
  });

  if (incident.status === 'REPORTED' && incident.corroborations.length >= 2) {
    incident.status = 'CORROBORATING';
  }

  incident.auditLog.push({
    action: 'CORROBORATED',
    actor: userName,
    timestamp: new Date().toISOString(),
  });

  incident.updatedAt = new Date().toISOString();

  return res.json({
    message: 'Corroboration logged successfully',
    corroborationCount: incident.corroborations.length,
    status: incident.status,
  });
};

export const acceptResponsibility = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const incident = incidentDatabase.find((inc) => inc.id === id || inc.ticketNumber === id);
  if (!incident) {
    return res.status(404).json({ error: `Incident not found with ID ${id}` });
  }

  // Only REPORTED or CORROBORATING incidents can be accepted
  if (incident.status !== 'REPORTED' && incident.status !== 'CORROBORATING') {
    return res.status(400).json({
      error: `Invalid State Transition: Cannot accept responsibility from status ${incident.status}`,
    });
  }

  const institutionId = req.user?.id || 'usr-institution-01';
  const institutionName = req.body.institutionName || 'Ambo Water & Energy Bureau';

  incident.institutionId = institutionId;
  incident.institutionName = institutionName;
  incident.status = 'ACCEPTED';
  incident.auditLog.push({
    action: 'ACCEPTED',
    actor: institutionName,
    timestamp: new Date().toISOString(),
    details: 'Institution formally accepted responsibility for SLA & restoration.',
  });
  incident.updatedAt = new Date().toISOString();

  return res.json({ message: 'Responsibility accepted by named institution', status: incident.status, data: incident });
};

export const assignTechnician = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const incident = incidentDatabase.find((inc) => inc.id === id || inc.ticketNumber === id);
  if (!incident) {
    return res.status(404).json({ error: `Incident not found with ID ${id}` });
  }

  if (incident.status !== 'ACCEPTED' && incident.status !== 'DISPUTED') {
    return res.status(400).json({
      error: `Invalid State Transition: Technician can only be assigned after incident is ACCEPTED or DISPUTED (for re-work). Current: ${incident.status}`,
    });
  }

  const { technicianId, technicianName } = req.body;
  if (!technicianId) {
    return res.status(400).json({ error: 'technicianId is required' });
  }

  const isReassignment = incident.status === 'DISPUTED';
  incident.assignedTechId = technicianId;
  incident.assignedTechName = technicianName || 'Certified Technician';
  incident.status = 'ASSIGNED';
  incident.auditLog.push({
    action: isReassignment ? 'REASSIGNED' : 'ASSIGNED',
    actor: incident.institutionName || 'Managing Institution',
    timestamp: new Date().toISOString(),
    details: isReassignment
      ? `Re-assigned work order to technician ${incident.assignedTechName} following dispute`
      : `Dispatched work order to technician ${incident.assignedTechName}`,
  });
  incident.updatedAt = new Date().toISOString();

  return res.json({ message: 'Technician successfully assigned', status: incident.status, data: incident });
};

export const disputeIncident = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const incident = incidentDatabase.find((inc) => inc.id === id || inc.ticketNumber === id);
  if (!incident) {
    return res.status(404).json({ error: `Incident not found with ID ${id}` });
  }

  // Citizen or community can dispute if status is REPAIR_CLAIMED, VERIFIED, ASSIGNED, or already DISPUTED (corroborating failure)
  if (incident.status !== 'REPAIR_CLAIMED' && incident.status !== 'VERIFIED' && incident.status !== 'ASSIGNED' && incident.status !== 'DISPUTED') {
    return res.status(400).json({
      error: `Invalid State Transition: Cannot dispute an incident in status ${incident.status}. Can only dispute active claims or ongoing disputes.`,
    });
  }

  const actorName = req.user?.email || 'Community Resident';
  const notes = req.body.notes || 'Community resident inspection: Water is NOT flowing on-site after claimed repair.';

  incident.status = 'DISPUTED';
  incident.verification = {
    verifierId: req.user?.id || 'usr-citizen-dispute',
    verifierName: actorName,
    isRestored: false,
    waterFlowVideoUrl: '',
    flowRateLitersPerMin: 0,
    verifierCoordinates: req.body.coordinates || { lat: 8.9806, lng: 37.8532 },
    notes: `Community Dispute: ${notes}`,
    verifiedAt: new Date().toISOString(),
  };

  incident.auditLog.push({
    action: 'DISPUTED',
    actor: actorName,
    timestamp: new Date().toISOString(),
    details: `Restoration DISPUTED: ${notes}. Escrow release locked; returned for re-work.`,
  });

  incident.updatedAt = new Date().toISOString();

  return res.json({
    message: 'Dispute recorded. Repair rejected: water is not flowing. Work order returned for re-work.',
    status: incident.status,
    data: incident,
  });
};
