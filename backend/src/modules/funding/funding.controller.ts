import { Request, Response } from 'express';

export const listFundingPools = async (req: Request, res: Response) => {
  return res.json({
    pools: [
      {
        id: 'pool-oromia-water-2026',
        name: 'Oromia Rural Water Restoration Fund',
        totalCommittedSol: 500,
        disbursedSol: 185,
        heldInEscrowSol: 315,
        activeIncidentsCount: 14,
      },
    ],
  });
};

export const releaseEscrow = async (req: Request, res: Response) => {
  const { escrowId } = req.params;
  return res.json({
    message: `Escrow ${escrowId} released successfully upon independent verification!`,
    txSignature: '5J4...mockSolanaTxSignature...8kP',
    status: 'RELEASED',
  });
};
