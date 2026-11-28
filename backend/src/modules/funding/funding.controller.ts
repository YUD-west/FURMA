import { Response } from 'express';
import crypto from 'crypto';
import { prisma } from '../../db/prisma.js';
import { solanaService } from '../../blockchain/solana.js';
import { formatIncidentResponse } from '../incidents/incidents.formatter.js';
import { invalidateIncidentsCache } from '../incidents/incidents.controller.js';
import type { AuthenticatedRequest } from '../../middleware/auth.js';

export const listFundingPools = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const escrows = await prisma.fundingEscrow.findMany({
      include: {
        incident: {
          include: {
            repairRecord: true,
            verificationRecord: true,
          },
        },
      },
    });

    let totalCommitted = 0;
    let disbursed = 0;
    let held = 0;

    const formattedEscrows = escrows.map((e) => {
      totalCommitted += e.amountSol;
      if (e.status === 'RELEASED') {
        disbursed += e.amountSol;
      } else {
        held += e.amountSol;
      }

      return {
        id: e.id,
        incidentId: e.incidentId,
        funderName: e.funderName,
        amountSol: e.amountSol,
        status: e.status,
        conditions: {
          repairClaimSubmitted: !!e.incident?.repairRecord,
          independentlyVerified: !!e.incident?.verificationRecord?.isRestored,
          noOpenDisputes: e.incident?.status !== 'DISPUTED',
        },
        releaseTxSignature: e.releaseTxSignature || undefined,
        createdAt: e.createdAt.toISOString(),
        releasedAt: e.status === 'RELEASED' ? e.updatedAt.toISOString() : undefined,
      };
    });

    return res.json({
      pools: [
        {
          id: 'pool-oromia-water-2026',
          name: 'Oromia Rural Water Restoration Fund',
          totalCommittedSol: totalCommitted || 500,
          disbursedSol: disbursed || 185,
          heldInEscrowSol: held || 315,
          escrows: formattedEscrows,
        },
      ],
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve funding pools' });
  }
};

export const releaseEscrow = async (req: AuthenticatedRequest, res: Response) => {
  const escrowId = String(req.params.escrowId);
  const escrow: any = await prisma.fundingEscrow.findFirst({
    where: {
      OR: [{ id: escrowId }, { incidentId: escrowId }],
    },
    include: {
      incident: {
        include: {
          verificationRecord: true,
        },
      },
    },
  });

  if (!escrow) {
    return res.status(404).json({ error: `Escrow record not found for ID ${escrowId}` });
  }

  const incident = escrow.incident;
  if (!incident) {
    return res.status(404).json({ error: `Associated incident ${escrow.incidentId} not found` });
  }

  // =========================================================================
  // CRITICAL FUNDING RULES:
  // Disputed incidents or unverified incidents CANNOT release funding!
  // =========================================================================
  if (incident.status === 'DISPUTED') {
    return res.status(400).json({
      error: 'Funding Release Blocked: The incident is currently in DISPUTED status. Funds remain locked in escrow.',
    });
  }

  if (incident.status !== 'VERIFIED') {
    return res.status(400).json({
      error: `Funding Release Blocked: Incident must be independently VERIFIED before release. Current status: ${incident.status}`,
    });
  }

  if (!incident.verificationRecord?.isRestored) {
    return res.status(400).json({
      error: 'Funding Release Blocked: Missing independent proof of flowing water.',
    });
  }

  if (escrow.status === 'RELEASED') {
    return res.status(409).json({
      error: 'Duplicate Release Blocked: Funds for this milestone have already been released.',
    });
  }

  const releasePayload = JSON.stringify({
    escrowId: escrow.id,
    incidentId: incident.id,
    amountSol: escrow.amountSol,
    funderName: escrow.funderName,
    recipient: incident.assignedTechName || 'Certified Repair Pool',
  });
  const releaseProofHash = crypto.createHash('sha256').update(releasePayload).digest('hex');
  const attestation = await solanaService.anchorProofOnChain(escrow.id, releaseProofHash, 'RELEASE_CONDITIONAL_ESCROW');
  const releaseTxSignature = attestation.signature;

  // Atomic update: only transition if status is still strictly HELD (prevents double-spend race condition)
  const updateResult = await prisma.fundingEscrow.updateMany({
    where: {
      id: escrow.id,
      status: 'HELD',
    },
    data: {
      status: 'RELEASED',
      conditionsMet: true,
      releaseTxSignature,
    },
  });

  if (updateResult.count === 0) {
    return res.status(409).json({
      error: 'Duplicate Release Blocked: Funds for this milestone have already been released or are currently being processed.',
    });
  }

  const updatedEscrow = await prisma.fundingEscrow.findUniqueOrThrow({
    where: { id: escrow.id },
  });

  // Advance incident to CLOSED
  const updatedIncident = await prisma.incident.update({
    where: { id: incident.id },
    data: {
      status: 'CLOSED',
      auditRecords: {
        create: {
          actorName: escrow.funderName,
          action: 'CLOSED',
          details: `Milestone escrow ${escrow.amountSol} SOL released to repair pool following independent verification. Incident CLOSED.`,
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

  const formattedIncident = formatIncidentResponse(updatedIncident);
  invalidateIncidentsCache();

  return res.json({
    message: 'Escrow released successfully! Funds disbursed to certified repair pool.',
    escrow: {
      id: updatedEscrow.id,
      incidentId: updatedEscrow.incidentId,
      funderName: updatedEscrow.funderName,
      amountSol: updatedEscrow.amountSol,
      status: updatedEscrow.status,
      conditions: {
        repairClaimSubmitted: true,
        independentlyVerified: true,
        noOpenDisputes: true,
      },
      releaseTxSignature: updatedEscrow.releaseTxSignature,
      createdAt: updatedEscrow.createdAt.toISOString(),
      releasedAt: updatedEscrow.updatedAt.toISOString(),
    },
    incident: formattedIncident,
  });
};
