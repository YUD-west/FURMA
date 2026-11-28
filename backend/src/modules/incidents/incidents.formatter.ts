export function formatIncidentResponse(inc: any) {
  let evidenceMediaUrls: string[] = [];
  try {
    evidenceMediaUrls = typeof inc.evidenceMediaUrls === 'string' ? JSON.parse(inc.evidenceMediaUrls) : (inc.evidenceMediaUrls || []);
  } catch {
    evidenceMediaUrls = [];
  }

  let repairEvidence = undefined;
  if (inc.repairRecord) {
    let parts: string[] = [];
    let media: string[] = [];
    try {
      parts = typeof inc.repairRecord.partsReplaced === 'string' ? JSON.parse(inc.repairRecord.partsReplaced) : inc.repairRecord.partsReplaced;
    } catch {
      parts = [];
    }
    try {
      media = typeof inc.repairRecord.evidenceMediaUrls === 'string' ? JSON.parse(inc.repairRecord.evidenceMediaUrls) : (inc.repairRecord.evidenceMediaUrls || []);
    } catch {
      media = [];
    }

    repairEvidence = {
      workDescription: inc.repairRecord.workDescription,
      partsReplaced: parts,
      evidenceMediaUrls: media,
      evidenceHashSha256: inc.repairRecord.evidenceHashSha256,
      completedAt: inc.repairRecord.completedAt instanceof Date ? inc.repairRecord.completedAt.toISOString() : inc.repairRecord.completedAt,
    };
  }

  let verification = undefined;
  if (inc.verificationRecord) {
    verification = {
      verifierId: inc.verificationRecord.verifierId,
      verifierName: inc.verificationRecord.verifier?.fullName || inc.verificationRecord.verifier?.email || 'Independent Field Auditor',
      isRestored: inc.verificationRecord.isRestored,
      waterFlowVideoUrl: inc.verificationRecord.waterFlowVideoUrl || '',
      flowRateLitersPerMin: inc.verificationRecord.flowRateLitersPerMin,
      verifierCoordinates: {
        lat: inc.verificationRecord.verifierLatitude,
        lng: inc.verificationRecord.verifierLongitude,
      },
      notes: inc.verificationRecord.verificationNotes || undefined,
      verifiedAt: inc.verificationRecord.verifiedAt instanceof Date ? inc.verificationRecord.verifiedAt.toISOString() : inc.verificationRecord.verifiedAt,
    };
  }

  const corroborations = (inc.corroborations || []).map((c: any) => ({
    userId: c.userId,
    userName: c.user?.fullName || c.user?.email || 'Resident Corroborator',
    notes: c.notes || undefined,
    createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : c.createdAt,
  }));

  const auditLog = (inc.auditRecords || []).map((a: any) => ({
    action: a.action,
    actor: a.actorName || a.actor?.fullName || a.actor?.email || 'System',
    timestamp: a.createdAt instanceof Date ? a.createdAt.toISOString() : a.createdAt,
    details: a.details || undefined,
  }));

  return {
    id: inc.id,
    ticketNumber: inc.ticketNumber,
    waterPointId: inc.waterPointId,
    waterPointCode: inc.waterPoint?.code || 'WP-ETH-UNKNOWN',
    waterPointName: inc.waterPoint?.name || 'Community Water Point',
    reporterId: inc.reporterId,
    reporterName: inc.reporter?.fullName || inc.reporter?.email || 'Community Resident',
    institutionId: inc.institutionId || undefined,
    institutionName: inc.institution?.name || (inc.institutionId ? 'Ambo Water & Energy Bureau' : undefined),
    assignedTechId: inc.assignedTechId || undefined,
    assignedTechName: inc.assignedTech?.fullName || (inc.assignedTechId ? 'Certified Technician' : undefined),
    status: inc.status,
    description: inc.description,
    breakageCategory: inc.breakageCategory,
    evidenceMediaUrls,
    corroborations,
    repairEvidence,
    verification,
    auditLog,
    createdAt: inc.createdAt instanceof Date ? inc.createdAt.toISOString() : inc.createdAt,
    updatedAt: inc.updatedAt instanceof Date ? inc.updatedAt.toISOString() : inc.updatedAt,
  };
}
