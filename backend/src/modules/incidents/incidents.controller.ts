import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../db/prisma.js';
import { mockStore, safeDbQuery } from '../../db/mockStore.js';
import { logger } from '../../utils/logger.js';
import { generateTicketNumber } from '../../utils/ticket.js';
import { formatIncidentResponse } from './incidents.formatter.js';
import type { AuthenticatedRequest } from '../../middleware/auth.js';

const reportIncidentSchema = z.object({
  waterPointId: z.string().min(1, 'Water point ID is required'),
  waterPointCode: z.string().optional(),
  waterPointName: z.string().optional(),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  breakageCategory: z.enum(['PUMP_FAILURE', 'PIPE_LEAK', 'CONTAMINATION', 'ELECTRICAL', 'STRUCTURAL']).default('PUMP_FAILURE'),
  evidenceMediaUrls: z.array(z.string()).default([]),
});

const incidentInclude = {
  waterPoint: true,
  reporter: true,
  institution: true,
  assignedTech: true,
  corroborations: {
    include: { user: true },
  },
  repairRecord: {
    include: { technician: true },
  },
  verificationRecord: {
    include: { verifier: true },
  },
  auditRecords: {
    include: { actor: true },
    orderBy: { createdAt: 'asc' as const },
  },
  fundingEscrow: true,
};

interface CachedIncidentResponse {
  data: any[];
  count: number;
  timestamp: number;
}

let cachedIncidents: CachedIncidentResponse | null = null;
const CACHE_TTL_MS = 6000;

export const invalidateIncidentsCache = () => {
  cachedIncidents = null;
};

export const listIncidents = async (req: AuthenticatedRequest, res: Response) => {
  const { status, waterPointId } = req.query;

  // Ultra-fast path: serve in-memory response if query is unfiltered and fresh (<6s)
  if (!status && !waterPointId && cachedIncidents && Date.now() - cachedIncidents.timestamp < CACHE_TTL_MS) {
    return res.json({ data: cachedIncidents.data, count: cachedIncidents.count });
  }

  try {
    const result = await safeDbQuery(
      async () => {
        const whereClause: any = {};
        if (status && typeof status === 'string') {
          whereClause.status = status;
        }
        if (waterPointId && typeof waterPointId === 'string') {
          whereClause.waterPointId = waterPointId;
        }

        const incidents = await prisma.incident.findMany({
          where: whereClause,
          include: incidentInclude,
          orderBy: { createdAt: 'desc' },
        });

        if (!incidents || incidents.length === 0) {
          let mockList = mockStore.getIncidentsFormatted();
          if (status && typeof status === 'string') mockList = mockList.filter((i) => i.status === status);
          if (waterPointId && typeof waterPointId === 'string') mockList = mockList.filter((i) => i.waterPointId === waterPointId);
          return { data: mockList, count: mockList.length };
        }

        const formatted = incidents.map(formatIncidentResponse);
        return { data: formatted, count: formatted.length };
      },
      () => {
        let mockList = mockStore.getIncidentsFormatted();
        if (status && typeof status === 'string') mockList = mockList.filter((i) => i.status === status);
        if (waterPointId && typeof waterPointId === 'string') mockList = mockList.filter((i) => i.waterPointId === waterPointId);
        return { data: mockList, count: mockList.length };
      }
    );

    if (!status && !waterPointId) {
      cachedIncidents = {
        data: result.data,
        count: result.count,
        timestamp: Date.now(),
      };
    }

    return res.json(result);
  } catch (err) {
    let mockList = mockStore.getIncidentsFormatted();
    if (status && typeof status === 'string') mockList = mockList.filter((i) => i.status === status);
    if (waterPointId && typeof waterPointId === 'string') mockList = mockList.filter((i) => i.waterPointId === waterPointId);
    return res.json({ data: mockList, count: mockList.length });
  }
};

export const getIncidentById = async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);

  try {
    const incidentData = await safeDbQuery(
      async () => {
        const incident = await prisma.incident.findFirst({
          where: {
            OR: [{ id }, { ticketNumber: id }],
          },
          include: incidentInclude,
        });

        if (!incident) {
          const mockFound = mockStore.getIncidentsFormatted().find((i) => i.id === id || i.ticketNumber === id);
          return mockFound ? { data: mockFound } : null;
        }

        return { data: formatIncidentResponse(incident) };
      },
      () => {
        const mockFound = mockStore.getIncidentsFormatted().find((i) => i.id === id || i.ticketNumber === id);
        return mockFound ? { data: mockFound } : null;
      }
    );

    if (!incidentData) {
      return res.status(404).json({ error: `Incident not found with ID ${id}` });
    }

    return res.json(incidentData);
  } catch (err) {
    const mockFound = mockStore.getIncidentsFormatted().find((i) => i.id === id || i.ticketNumber === id);
    if (!mockFound) {
      return res.status(404).json({ error: `Incident not found with ID ${id}` });
    }
    return res.json({ data: mockFound });
  }
};

export const reportIncident = async (req: AuthenticatedRequest, res: Response) => {
  const parseResult = reportIncidentSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: 'Validation Error', details: parseResult.error.format() });
  }

  const { waterPointId, description, breakageCategory, evidenceMediaUrls } = parseResult.data;
  
  // Verify water point exists by primary ID or public code
  const waterPoint = await prisma.waterPoint.findFirst({
    where: {
      OR: [
        { id: waterPointId },
        { code: waterPointId },
      ],
    },
  });
  if (!waterPoint) {
    return res.status(404).json({ error: `Water point with ID or Code '${waterPointId}' does not exist.` });
  }

  const reporterId = req.user?.id || 'usr-citizen-01';
  const reporterUser = await prisma.user.findUnique({ where: { id: reporterId } });
  const reporterName = reporterUser?.fullName || reporterUser?.email || 'Community Resident';

  let incident: any = null;
  let attempts = 0;
  const maxAttempts = 5;

  while (attempts < maxAttempts) {
    attempts++;
    const ticketNumber = generateTicketNumber();
    try {
      incident = await prisma.incident.create({
        data: {
          ticketNumber,
          waterPointId: waterPoint.id,
          reporterId,
          status: 'REPORTED',
          description,
          breakageCategory,
          evidenceMediaUrls: JSON.stringify(evidenceMediaUrls),
          auditRecords: {
            create: {
              actorId: reporterId,
              actorName: reporterName,
              action: 'REPORTED',
              details: `Incident reported: ${description}`,
            },
          },
        },
        include: incidentInclude,
      });
      break;
    } catch (err: any) {
      if (err.code === 'P2002' && err.meta?.target?.includes('ticketNumber') && attempts < maxAttempts) {
        logger.warn(`Ticket number collision detected (${ticketNumber}), retrying attempt ${attempts + 1}/${maxAttempts}...`);
        continue;
      }
      throw err;
    }
  }

  if (!incident) {
    return res.status(500).json({ error: 'Failed to generate a unique ticket number. Please try again.' });
  }

  const formatted = formatIncidentResponse(incident);
  invalidateIncidentsCache();
  return res.status(201).json({ message: 'Incident reported successfully', data: formatted });
};

export const corroborateIncident = async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  const incident: any = await prisma.incident.findFirst({
    where: { OR: [{ id }, { ticketNumber: id }] },
    include: { corroborations: true },
  });

  if (!incident) {
    return res.status(404).json({ error: `Incident not found with ID ${id}` });
  }

  const userId = req.user?.id || 'usr-citizen-02';
  const user = await prisma.user.findUnique({ where: { id: userId } });
  const userName = user?.fullName || user?.email || 'Neighboring Resident';

  // Anti-collusion check: reporter cannot corroborate their own report
  if (incident.reporterId && incident.reporterId === userId) {
    return res.status(403).json({
      error: 'Anti-Collusion Invariant Violation: Incident reporters cannot corroborate their own incident report.',
    });
  }

  // Prevent duplicate corroborations from the same user
  const alreadyCorroborated = incident.corroborations.some((c: any) => c.userId === userId);
  if (alreadyCorroborated) {
    return res.status(409).json({ error: 'You have already corroborated this incident report' });
  }

  try {
    await prisma.corroboration.create({
      data: {
        incidentId: incident.id,
        userId,
        notes: req.body.notes || null,
      },
    });
  } catch (err: any) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'You have already corroborated this incident report' });
    }
    throw err;
  }

  const currentCount = incident.corroborations.length + 1;
  let newStatus = incident.status;
  if (incident.status === 'REPORTED' && currentCount >= 2) {
    newStatus = 'CORROBORATING';
    await prisma.incident.update({
      where: { id: incident.id },
      data: { status: newStatus },
    });
  }

  await prisma.auditRecord.create({
    data: {
      incidentId: incident.id,
      actorId: userId,
      actorName: userName,
      action: 'CORROBORATED',
      details: req.body.notes || 'Community resident confirmed water is not flowing',
    },
  });

  invalidateIncidentsCache();
  return res.json({
    message: 'Corroboration logged successfully',
    corroborationCount: currentCount,
    status: newStatus,
  });
};

export const acceptResponsibility = async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  const incident: any = await prisma.incident.findFirst({
    where: { OR: [{ id }, { ticketNumber: id }] },
  });

  if (!incident) {
    return res.status(404).json({ error: `Incident not found with ID ${id}` });
  }

  // Only REPORTED or CORROBORATING incidents can be accepted
  if (incident.status !== 'REPORTED' && incident.status !== 'CORROBORATING') {
    return res.status(400).json({
      error: `Invalid State Transition: Cannot accept responsibility from status ${incident.status}`,
    });
  }

  let institutionId = 'org-ambo-water';
  const institutionName = req.body.institutionName || 'Ambo Water & Energy Bureau';

  if (req.user?.id) {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (user?.organizationId) {
      institutionId = user.organizationId;
    }
  }

  const updated = await prisma.incident.update({
    where: { id: incident.id },
    data: {
      institutionId,
      status: 'ACCEPTED',
      auditRecords: {
        create: {
          actorId: req.user?.id || 'usr-institution-01',
          actorName: institutionName,
          action: 'ACCEPTED',
          details: 'Institution formally accepted responsibility for SLA & restoration.',
        },
      },
    },
    include: incidentInclude,
  });

  invalidateIncidentsCache();
  return res.json({
    message: 'Responsibility accepted by named institution',
    status: updated.status,
    data: formatIncidentResponse(updated),
  });
};

export const assignTechnician = async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  const incident: any = await prisma.incident.findFirst({
    where: { OR: [{ id }, { ticketNumber: id }] },
  });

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
  const updated = await prisma.incident.update({
    where: { id: incident.id },
    data: {
      assignedTechId: technicianId,
      status: 'ASSIGNED',
      auditRecords: {
        create: {
          actorId: req.user?.id || 'usr-institution-01',
          actorName: 'Managing Institution',
          action: isReassignment ? 'REASSIGNED' : 'ASSIGNED',
          details: isReassignment
            ? `Re-assigned work order to technician ${technicianName || technicianId} following dispute`
            : `Dispatched work order to technician ${technicianName || technicianId}`,
        },
      },
    },
    include: incidentInclude,
  });

  invalidateIncidentsCache();
  return res.json({
    message: 'Technician successfully assigned',
    status: updated.status,
    data: formatIncidentResponse(updated),
  });
};

export const disputeIncident = async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  const incident: any = await prisma.incident.findFirst({
    where: { OR: [{ id }, { ticketNumber: id }] },
    include: { verificationRecord: true },
  });

  if (!incident) {
    return res.status(404).json({ error: `Incident not found with ID ${id}` });
  }

  if (
    incident.status !== 'REPAIR_CLAIMED' &&
    incident.status !== 'VERIFIED' &&
    incident.status !== 'ASSIGNED' &&
    incident.status !== 'DISPUTED'
  ) {
    return res.status(400).json({
      error: `Invalid State Transition: Cannot dispute an incident in status ${incident.status}. Can only dispute active claims or ongoing disputes.`,
    });
  }

  const actorId = req.user?.id || 'usr-citizen-01';
  const actorName = req.user?.email || 'Community Resident';
  const notes = req.body.notes || 'Community resident inspection: Water is NOT flowing on-site after claimed repair.';
  const coords = req.body.coordinates || { lat: 8.9806, lng: 37.8532 };

  // Upsert verification record with isRestored: false
  if (incident.verificationRecord) {
    await prisma.verificationRecord.update({
      where: { incidentId: incident.id },
      data: {
        isRestored: false,
        verificationNotes: `Community Dispute: ${notes}`,
        verifierLatitude: coords.lat,
        verifierLongitude: coords.lng,
      },
    });
  } else {
    await prisma.verificationRecord.create({
      data: {
        incidentId: incident.id,
        verifierId: actorId,
        isRestored: false,
        waterFlowVideoUrl: '',
        flowRateLitersPerMin: 0,
        verifierLatitude: coords.lat,
        verifierLongitude: coords.lng,
        verificationNotes: `Community Dispute: ${notes}`,
      },
    });
  }

  const updated = await prisma.incident.update({
    where: { id: incident.id },
    data: {
      status: 'DISPUTED',
      auditRecords: {
        create: {
          actorId,
          actorName,
          action: 'DISPUTED',
          details: `Restoration DISPUTED: ${notes}. Escrow release locked; returned for re-work.`,
        },
      },
    },
    include: incidentInclude,
  });

  invalidateIncidentsCache();
  return res.json({
    message: 'Dispute recorded. Repair rejected: water is not flowing. Work order returned for re-work.',
    status: updated.status,
    data: formatIncidentResponse(updated),
  });
};
