import { Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../../db/prisma.js';
import { formatIncidentResponse } from '../incidents/incidents.formatter.js';
import { invalidateIncidentsCache } from '../incidents/incidents.controller.js';
import type { AuthenticatedRequest } from '../../middleware/auth.js';

const submitRepairSchema = z.object({
  incidentId: z.string().min(1, 'incidentId is required'),
  workDescription: z.string().min(10, 'Work description must be at least 10 characters'),
  partsReplaced: z.array(z.string()).min(1, 'At least one part replacement must be recorded'),
  evidenceMediaUrls: z.array(z.string()).default([]),
});

export const submitRepairClaim = async (req: AuthenticatedRequest, res: Response) => {
  const parseResult = submitRepairSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: 'Validation Error', details: parseResult.error.format() });
  }

  const { incidentId, workDescription, partsReplaced, evidenceMediaUrls } = parseResult.data;
  const incident: any = await prisma.incident.findFirst({
    where: { OR: [{ id: incidentId }, { ticketNumber: incidentId }] },
    include: { repairRecord: true },
  });

  if (!incident) {
    return res.status(404).json({ error: `Incident not found with ID ${incidentId}` });
  }

  // State machine check: incident must be ASSIGNED or DISPUTED (for re-work claim)
  if (incident.status !== 'ASSIGNED' && incident.status !== 'DISPUTED') {
    return res.status(400).json({
      error: `Invalid State Transition: Repair claim can only be submitted for ASSIGNED or DISPUTED incidents. Current: ${incident.status}`,
    });
  }

  const callerId = req.user?.id;
  const callerRole = req.user?.role;

  // Authorization check: If incident has an assigned technician, only that assigned technician or ADMIN can submit a repair claim
  if (incident.assignedTechId && callerId) {
    if (callerId !== incident.assignedTechId && callerRole !== 'ADMIN') {
      return res.status(403).json({
        error: `Unauthorized Technician: Only the assigned certified technician (${incident.assignedTechId}) can submit a repair claim for this incident.`,
      });
    }
  }

  const technicianId = callerId || incident.assignedTechId || 'usr-tech-01';
  const technicianUser = await prisma.user.findUnique({ where: { id: technicianId } });
  const technicianName = technicianUser?.fullName || technicianUser?.email || 'Certified Technician';

  // Compute SHA-256 evidence digest for tamper-evidence
  const evidenceDigest = crypto
    .createHash('sha256')
    .update(JSON.stringify({ incidentId: incident.id, workDescription, partsReplaced, evidenceMediaUrls, timestamp: Date.now() }))
    .digest('hex');

  if (incident.repairRecord) {
    await prisma.repairRecord.update({
      where: { incidentId: incident.id },
      data: {
        technicianId,
        workDescription,
        partsReplaced: JSON.stringify(partsReplaced),
        evidenceMediaUrls: JSON.stringify(evidenceMediaUrls),
        evidenceHashSha256: evidenceDigest,
        completedAt: new Date(),
      },
    });
  } else {
    await prisma.repairRecord.create({
      data: {
        incidentId: incident.id,
        technicianId,
        workDescription,
        partsReplaced: JSON.stringify(partsReplaced),
        evidenceMediaUrls: JSON.stringify(evidenceMediaUrls),
        evidenceHashSha256: evidenceDigest,
        completedAt: new Date(),
      },
    });
  }

  const updatedIncident = await prisma.incident.update({
    where: { id: incident.id },
    data: {
      status: 'REPAIR_CLAIMED',
      auditRecords: {
        create: {
          actorId: technicianId,
          actorName: technicianName,
          action: 'REPAIR_CLAIMED',
          details: `Technician submitted repair claim. Parts: ${partsReplaced.join(', ')}. SHA-256: ${evidenceDigest.slice(0, 16)}...`,
        },
      },
    },
    include: {
      waterPoint: true,
      reporter: true,
      institution: true,
      assignedTech: true,
      corroborations: { include: { user: true } },
      repairRecord: { include: { technician: true } },
      verificationRecord: { include: { verifier: true } },
      auditRecords: { include: { actor: true }, orderBy: { createdAt: 'asc' } },
      fundingEscrow: true,
    },
  });

  const formatted = formatIncidentResponse(updatedIncident);
  invalidateIncidentsCache();

  return res.status(201).json({
    message: 'Repair claim submitted successfully. Incident status is REPAIR_CLAIMED (Awaiting Step 6 Independent Verification).',
    status: updatedIncident.status,
    repairEvidence: formatted.repairEvidence,
    incident: formatted,
  });
};
