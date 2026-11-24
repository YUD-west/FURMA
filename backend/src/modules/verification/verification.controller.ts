import { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../../middleware/auth.js';
import { incidentDatabase } from '../incidents/incidents.controller.js';

const submitVerificationSchema = z.object({
  isRestored: z.boolean(),
  waterFlowVideoUrl: z.string().min(1, 'Water flow proof video URL is required'),
  flowRateLitersPerMin: z.number().positive('Flow rate must be a positive number').optional(),
  verifierLatitude: z.number().min(-90).max(90),
  verifierLongitude: z.number().min(-180).max(180),
  notes: z.string().optional(),
});

export const submitVerification = async (req: AuthenticatedRequest, res: Response) => {
  const { incidentId } = req.params;
  const parseResult = submitVerificationSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: 'Validation Error', details: parseResult.error.format() });
  }

  const incident = incidentDatabase.find((inc) => inc.id === incidentId || inc.ticketNumber === incidentId);
  if (!incident) {
    return res.status(404).json({ error: `Incident not found with ID ${incidentId}` });
  }

  // State machine check: incident must be in REPAIR_CLAIMED
  if (incident.status !== 'REPAIR_CLAIMED' && incident.status !== 'UNDER_VERIFICATION') {
    return res.status(400).json({
      error: `Invalid State Transition: Verification can only be performed on REPAIR_CLAIMED incidents. Current: ${incident.status}`,
    });
  }

  const verifierId = req.user?.id || 'usr-verifier-01';
  const verifierName = req.user?.email || 'Independent Field Verifier';

  // =========================================================================
  // CRITICAL ANTI-COLLUSION INVARIANTS:
  // 1. Technician cannot verify their own work!
  // 2. Managing institution cannot act as independent verifier on own asset!
  // =========================================================================
  if (incident.assignedTechId && verifierId === incident.assignedTechId) {
    return res.status(403).json({
      error: 'Anti-Collusion Invariant Violation: Technicians are strictly prohibited from verifying their own repairs.',
    });
  }

  if (incident.institutionId && verifierId === incident.institutionId) {
    return res.status(403).json({
      error: 'Anti-Collusion Invariant Violation: Managing institutions cannot act as the independent third-party verifier.',
    });
  }

  const { isRestored, waterFlowVideoUrl, flowRateLitersPerMin, verifierLatitude, verifierLongitude, notes } = parseResult.data;

  const verificationRecord = {
    verifierId,
    verifierName,
    isRestored,
    waterFlowVideoUrl,
    flowRateLitersPerMin,
    verifierCoordinates: { lat: verifierLatitude, lng: verifierLongitude },
    notes,
    verifiedAt: new Date().toISOString(),
  };

  incident.verification = verificationRecord;

  if (isRestored) {
    incident.status = 'VERIFIED';
    incident.auditLog.push({
      action: 'VERIFIED',
      actor: verifierName,
      timestamp: new Date().toISOString(),
      details: `Restoration independently verified. Flow rate: ${flowRateLitersPerMin ?? 'N/A'} L/min. Video proof verified.`,
    });
  } else {
    incident.status = 'DISPUTED';
    incident.auditLog.push({
      action: 'DISPUTED',
      actor: verifierName,
      timestamp: new Date().toISOString(),
      details: `Restoration DISPUTED by independent verifier: Water is not flowing or quality substandard. Notes: ${notes || 'None'}`,
    });
  }

  incident.updatedAt = new Date().toISOString();

  return res.status(200).json({
    message: isRestored
      ? 'Physical restoration verified! Water is flowing and verifiable proof is logged.'
      : 'Dispute recorded. Repair rejected and incident remains open for re-work.',
    status: incident.status,
    verification: verificationRecord,
    incident,
  });
};
