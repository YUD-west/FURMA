export type UserRole =
  | 'CITIZEN'
  | 'TECHNICIAN'
  | 'INSTITUTION'
  | 'VERIFIER'
  | 'FUNDER'
  | 'ADMIN';

export type IncidentStatus =
  | 'REPORTED'
  | 'CORROBORATING'
  | 'ACCEPTED'
  | 'ASSIGNED'
  | 'REPAIR_CLAIMED'
  | 'UNDER_VERIFICATION'
  | 'VERIFIED'
  | 'DISPUTED'
  | 'CLOSED';

export interface WaterPoint {
  id: string;
  name: string;
  code: string;
  region: string;
  woreda: string;
  kebele: string;
  latitude: number;
  longitude: number;
  hardwareType: string;
  functionalState: 'FUNCTIONAL' | 'NON_FUNCTIONAL' | 'PARTIAL';
}

export interface Incident {
  id: string;
  ticketNumber: string;
  waterPointId: string;
  waterPointCode?: string;
  waterPointName?: string;
  reporterId: string;
  reporterName: string;
  institutionId?: string;
  institutionName?: string;
  assignedTechId?: string;
  assignedTechName?: string;
  status: IncidentStatus;
  description: string;
  breakageCategory: string;
  evidenceMediaUrls: string[];
  corroborations: { userId: string; userName: string; notes?: string; createdAt: string }[];
  repairEvidence?: {
    workDescription: string;
    partsReplaced: string[];
    evidenceMediaUrls: string[];
    evidenceHashSha256: string;
    completedAt: string;
  };
  verification?: {
    verifierId: string;
    verifierName: string;
    isRestored: boolean;
    waterFlowVideoUrl: string;
    flowRateLitersPerMin?: number;
    verifierCoordinates: { lat: number; lng: number };
    notes?: string;
    verifiedAt: string;
  };
  auditLog: { action: string; actor: string; timestamp: string; details?: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface EscrowFunding {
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
