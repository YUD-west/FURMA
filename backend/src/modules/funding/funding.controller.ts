import { Response } from 'express';
import type { AuthenticatedRequest } from '../../middleware/auth.js';
import { incidentDatabase } from '../incidents/incidents.controller.js';

export interface StoredEscrow {
  id: string;
  incidentId: string;
  funderName: string;
  amountSol: number;
  status: 'HELD' | 'RELEASED' | 'REFUNDED';
  conditions: {
    repairClaimSubmitted: boolean;
    independentlyVerified: boolean;
    noOpenDisputes: boolean;
  };
  releaseTxSignature?: string;
  createdAt: string;
  releasedAt?: string;
}

export const escrowDatabase: StoredEscrow[] = [
  {
    id: 'esc-ambo-001',
    incidentId: 'inc-ambo-001',
    funderName: 'Oromia Rural Water Restoration Fund',
    amountSol: 25.0,
    status: 'HELD',
    conditions: {
      repairClaimSubmitted: true,
      independentlyVerified: false,
      noOpenDisputes: true,
    },
    createdAt: new Date(Date.now() - 172800000).toISOString(),
  },
];

export const listFundingPools = async (req: AuthenticatedRequest, res: Response) => {
  return res.json({
    pools: [
      {
        id: 'pool-oromia-water-2026',
        name: 'Oromia Rural Water Restoration Fund',
        totalCommittedSol: 500,
        disbursedSol: 185,
        heldInEscrowSol: 315,
        escrows: escrowDatabase,
      },
    ],
  });
};

export const releaseEscrow = async (req: AuthenticatedRequest, res: Response) => {
  const { escrowId } = req.params;
  const escrow = escrowDatabase.find((e) => e.id === escrowId || e.incidentId === escrowId);
  if (!escrow) {
    return res.status(404).json({ error: `Escrow record not found for ID ${escrowId}` });
  }

  const incident = incidentDatabase.find((inc) => inc.id === escrow.incidentId);
  if (!incident) {
    return res.status(404).json({ error: `Associated incident ${escrow.incidentId} not found` });
  }

  // =========================================================================
  // CRITICAL FUNDING RULE:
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

  if (!incident.verification?.isRestored) {
    return res.status(400).json({
      error: 'Funding Release Blocked: Missing independent proof of flowing water.',
    });
  }

  if (escrow.status === 'RELEASED') {
    return res.status(409).json({
      error: 'Duplicate Release Blocked: Funds for this milestone have already been released.',
    });
  }

  // Execute release
  escrow.status = 'RELEASED';
  escrow.conditions.independentlyVerified = true;
  escrow.conditions.repairClaimSubmitted = true;
  escrow.conditions.noOpenDisputes = true;
  escrow.releasedAt = new Date().toISOString();
  escrow.releaseTxSignature = `5J4${Date.now()}mockDevnetAttestationSignature8kP`;

  // Advance incident to final state: CLOSED
  incident.status = 'CLOSED';
  incident.auditLog.push({
    action: 'CLOSED',
    actor: escrow.funderName,
    timestamp: new Date().toISOString(),
    details: `Milestone escrow ${escrow.amountSol} SOL released to repair pool following independent verification. Incident CLOSED.`,
  });
  incident.updatedAt = new Date().toISOString();

  return res.json({
    message: 'Escrow released successfully! Funds disbursed to certified repair pool.',
    escrow,
    incident,
  });
};
