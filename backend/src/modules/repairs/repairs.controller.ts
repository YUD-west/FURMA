import { Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../../middleware/auth.js';
import { incidentDatabase } from '../incidents/incidents.controller.js';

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
  const incident = incidentDatabase.find((inc) => inc.id === incidentId || inc.ticketNumber === incidentId);
  if (!incident) {
    return res.status(404).json({ error: `Incident not found with ID ${incidentId}` });
  }

  // State machine check: incident must be ASSIGNED or DISPUTED (for re-work claim)
  if (incident.status !== 'ASSIGNED' && incident.status !== 'DISPUTED') {
    return res.status(400).json({
      error: `Invalid State Transition: Repair claim can only be submitted for ASSIGNED or DISPUTED incidents. Current: ${incident.status}`,
    });
  }

  const technicianId = req.user?.id || incident.assignedTechId || 'usr-tech-01';
  const technicianName = req.user?.email || incident.assignedTechName || 'Certified Technician';

  // Compute SHA-256 evidence digest for tamper-evidence
  const evidenceDigest = crypto
    .createHash('sha256')
    .update(JSON.stringify({ incidentId, workDescription, partsReplaced, evidenceMediaUrls, timestamp: Date.now() }))
    .digest('hex');

  const repairClaim = {
    workDescription,
    partsReplaced,
    evidenceMediaUrls,
    evidenceHashSha256: evidenceDigest,
    completedAt: new Date().toISOString(),
  };

  incident.repairEvidence = repairClaim;
  // Advance state to REPAIR_CLAIMED (Crucial: This is only a CLAIM, not yet verified!)
  incident.status = 'REPAIR_CLAIMED';

  incident.auditLog.push({
    action: 'REPAIR_CLAIMED',
    actor: technicianName,
    timestamp: new Date().toISOString(),
    details: `Technician submitted repair claim. Parts: ${partsReplaced.join(', ')}. SHA-256: ${evidenceDigest.slice(0, 16)}...`,
  });

  incident.updatedAt = new Date().toISOString();

  return res.status(201).json({
    message: 'Repair claim submitted successfully. Incident status is REPAIR_CLAIMED (Awaiting Step 6 Independent Verification).',
    status: incident.status,
    repairEvidence: repairClaim,
    incident,
  });
};
