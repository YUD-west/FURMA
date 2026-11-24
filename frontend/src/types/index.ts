export type UserRole =
  | 'CITIZEN'
  | 'TECHNICIAN'
  | 'INSTITUTION'
  | 'VERIFIER'
  | 'FUNDER';

export type IncidentStatus =
  | 'REPORTED'
  | 'CORROBORATED'
  | 'ACCEPTED'
  | 'ASSIGNED'
  | 'REPAIR_CLAIMED'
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
  waterPointName?: string;
  status: IncidentStatus;
  description: string;
  breakageCategory: string;
  evidenceMediaUrls: string[];
  corroborationCount: number;
  responsibleInstitution?: string;
  assignedTechnician?: string;
  repairEvidence?: {
    workDescription: string;
    partsReplaced: string[];
    evidenceMediaUrls: string[];
    completedAt: string;
  };
  verification?: {
    isRestored: boolean;
    waterFlowVideoUrl: string;
    flowRateLitersPerMin?: number;
    verifierName: string;
    verifiedAt: string;
  };
  createdAt: string;
}

export interface EscrowFunding {
  id: string;
  incidentId: string;
  funderName: string;
  amountSol: number;
  status: 'HELD' | 'RELEASED' | 'REFUNDED';
  conditionsMet: boolean;
}
