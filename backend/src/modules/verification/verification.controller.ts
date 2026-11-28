import { Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../../db/prisma.js';
import { solanaService } from '../../blockchain/solana.js';
import { formatIncidentResponse } from '../incidents/incidents.formatter.js';
import { invalidateIncidentsCache } from '../incidents/incidents.controller.js';
import type { AuthenticatedRequest } from '../../middleware/auth.js';

const submitVerificationSchema = z.object({
  isRestored: z.boolean(),
  waterFlowVideoUrl: z.string().optional().default(''),
  flowRateLitersPerMin: z.number().min(0, 'Flow rate cannot be negative').optional(),
  verifierLatitude: z.number().min(-90).max(90),
  verifierLongitude: z.number().min(-180).max(180),
  notes: z.string().optional(),
});

export const submitVerification = async (req: AuthenticatedRequest, res: Response) => {
  const incidentId = String(req.params.incidentId);
  const parseResult = submitVerificationSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: 'Validation Error', details: parseResult.error.format() });
  }

  const incident: any = await prisma.incident.findFirst({
    where: { OR: [{ id: incidentId }, { ticketNumber: incidentId }] },
    include: { verificationRecord: true },
  });

  if (!incident) {
    return res.status(404).json({ error: `Incident not found with ID ${incidentId}` });
  }

  // State machine check: incident must be in REPAIR_CLAIMED or UNDER_VERIFICATION
  if (incident.status !== 'REPAIR_CLAIMED' && incident.status !== 'UNDER_VERIFICATION') {
    return res.status(400).json({
      error: `Invalid State Transition: Verification can only be performed on REPAIR_CLAIMED incidents. Current: ${incident.status}`,
    });
  }

  const verifierId = req.user?.id || 'usr-verifier-01';
  const verifierUser = await prisma.user.findUnique({ where: { id: verifierId } });
  const verifierName = verifierUser?.fullName || verifierUser?.email || 'Independent Field Verifier';

  // =========================================================================
  // CRITICAL ANTI-COLLUSION INVARIANTS:
  // 1. Technician cannot verify their own work!
  // 2. Managing institution cannot act as independent verifier on own asset!
  // 3. Reporting citizen cannot act as independent verifier!
  // =========================================================================
  if (incident.assignedTechId && verifierId === incident.assignedTechId) {
    return res.status(403).json({
      error: 'Anti-Collusion Invariant Violation: Technicians are strictly prohibited from verifying their own repairs.',
    });
  }

  if (
    incident.institutionId &&
    (verifierId === incident.institutionId || verifierUser?.organizationId === incident.institutionId || req.user?.role === 'INSTITUTION')
  ) {
    return res.status(403).json({
      error: 'Anti-Collusion Invariant Violation: Managing institutions cannot act as the independent third-party verifier.',
    });
  }

  if (incident.reporterId && verifierId === incident.reporterId) {
    return res.status(403).json({
      error: 'Anti-Collusion Invariant Violation: The reporting citizen cannot act as the independent third-party verifier.',
    });
  }

  const { isRestored, waterFlowVideoUrl, flowRateLitersPerMin, verifierLatitude, verifierLongitude, notes } = parseResult.data;

  // Physical restoration invariant: positive flow rate required if claimed restored
  if (isRestored && (!flowRateLitersPerMin || flowRateLitersPerMin <= 0)) {
    return res.status(400).json({
      error: 'Physical Invariant Violation: Positive water flow (> 0 L/min) is required to verify restoration.',
    });
  }

  // Geographic boundary invariant: Verifier must physically be within Ethiopia (3.0-15.0°N, 32.5-48.5°E)
  if (
    verifierLatitude < 3.0 || verifierLatitude > 15.0 ||
    verifierLongitude < 32.5 || verifierLongitude > 48.5
  ) {
    return res.status(400).json({
      error: 'Geographical Invariant Violation: Verifier GPS coordinates must be within Ethiopia (3.0-15.0°N, 32.5-48.5°E).',
    });
  }

  if (incident.verificationRecord) {
    await prisma.verificationRecord.update({
      where: { incidentId: incident.id },
      data: {
        verifierId,
        isRestored,
        waterFlowVideoUrl,
        flowRateLitersPerMin: flowRateLitersPerMin ?? null,
        verifierLatitude,
        verifierLongitude,
        verificationNotes: notes || null,
        verifiedAt: new Date(),
      },
    });
  } else {
    await prisma.verificationRecord.create({
      data: {
        incidentId: incident.id,
        verifierId,
        isRestored,
        waterFlowVideoUrl,
        flowRateLitersPerMin: flowRateLitersPerMin ?? null,
        verifierLatitude,
        verifierLongitude,
        verificationNotes: notes || null,
        verifiedAt: new Date(),
      },
    });
  }

  let attestation = null;
  if (isRestored) {
    const proofPayload = JSON.stringify({
      incidentId: incident.id,
      ticketNumber: incident.ticketNumber,
      verifierId,
      flowRateLitersPerMin: flowRateLitersPerMin ?? null,
      coordinates: { lat: verifierLatitude, lng: verifierLongitude },
      mediaUrl: waterFlowVideoUrl,
    });
    const proofHashHex = crypto.createHash('sha256').update(proofPayload).digest('hex');
    attestation = await solanaService.anchorProofOnChain(incident.id, proofHashHex, 'VERIFY_WATER_FLOW');
  }

  const newStatus = isRestored ? 'VERIFIED' : 'DISPUTED';
  const updated = await prisma.incident.update({
    where: { id: incident.id },
    data: {
      status: newStatus,
      auditRecords: {
        create: {
          actorId: verifierId,
          actorName: verifierName,
          action: newStatus,
          details: isRestored
            ? `Restoration independently verified. Flow rate: ${flowRateLitersPerMin ?? 'N/A'} L/min. Solana Devnet attestation: ${attestation?.signature || 'N/A'}`
            : `Restoration DISPUTED by independent verifier: Water is not flowing or quality substandard. Notes: ${notes || 'None'}`,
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

  const formatted = formatIncidentResponse(updated);
  invalidateIncidentsCache();

  return res.status(200).json({
    message: isRestored
      ? 'Physical restoration verified! Water is flowing and verifiable proof is logged.'
      : 'Dispute recorded. Repair rejected and incident remains open for re-work.',
    status: updated.status,
    verification: formatted.verification,
    solanaAttestation: attestation,
    incident: formatted,
  });
};
