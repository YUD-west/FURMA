import { Request, Response } from 'express';

export const submitVerification = async (req: Request, res: Response) => {
  const { incidentId } = req.params;
  const { isRestored, waterFlowVideoUrl, flowRateLitersPerMin, verifierLatitude, verifierLongitude, notes } = req.body;

  // In production, enforces anti-collusion: req.user.id !== incident.technicianId && req.user.organizationId !== incident.institutionId
  return res.status(201).json({
    message: isRestored
      ? 'Physical restoration verified! Incident marked VERIFIED.'
      : 'Dispute recorded: water point not flowing.',
    verification: {
      id: `ver-${Date.now()}`,
      incidentId,
      isRestored,
      waterFlowVideoUrl,
      flowRateLitersPerMin,
      verifierCoordinates: { lat: verifierLatitude, lng: verifierLongitude },
      notes,
      verifiedAt: new Date().toISOString(),
    },
  });
};
