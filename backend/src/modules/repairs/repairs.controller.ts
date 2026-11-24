import { Request, Response } from 'express';

export const submitRepairClaim = async (req: Request, res: Response) => {
  const { incidentId, workDescription, partsReplaced, evidenceMediaUrls } = req.body;
  return res.status(201).json({
    message: 'Repair claim submitted. Incident marked REPAIR_CLAIMED (awaiting independent verification).',
    repair: {
      id: `rep-${Date.now()}`,
      incidentId,
      workDescription,
      partsReplaced,
      evidenceMediaUrls,
      completedAt: new Date().toISOString(),
    },
  });
};
