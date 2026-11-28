import bcrypt from 'bcryptjs';
import { logger } from '../utils/logger.js';
import { isDatabaseConfigured } from '../config/index.js';

export interface MockUser {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: 'CITIZEN' | 'TECHNICIAN' | 'INSTITUTION' | 'VERIFIER' | 'FUNDER' | 'ADMIN';
  phone?: string | null;
  organizationId?: string | null;
  solanaPublicKey?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface MockWaterPoint {
  id: string;
  name: string;
  code: string;
  region: string;
  woreda: string;
  kebele: string;
  latitude: number;
  longitude: number;
  hardwareType: string;
  functionalState: 'FUNCTIONAL' | 'PARTIALLY_FUNCTIONAL' | 'NON_FUNCTIONAL';
  organizationId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MockEscrow {
  id: string;
  incidentId: string;
  funderName: string;
  amountSol: number;
  status: 'HELD' | 'RELEASED';
  conditionsMet: boolean;
  releaseTxSignature?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MockIncident {
  id: string;
  ticketNumber: string;
  waterPointId: string;
  reporterId: string;
  institutionId?: string;
  assignedTechId?: string;
  status: 'REPORTED' | 'CORROBORATING' | 'CORROBORATED' | 'ACCEPTED' | 'ASSIGNED' | 'REPAIR_CLAIMED' | 'UNDER_VERIFICATION' | 'VERIFIED' | 'DISPUTED' | 'CLOSED';
  description: string;
  breakageCategory: 'PUMP_FAILURE' | 'PIPE_LEAK' | 'CONTAMINATION' | 'ELECTRICAL' | 'STRUCTURAL';
  evidenceMediaUrls: string[];
  createdAt: string;
  updatedAt: string;
  waterPoint?: any;
  reporter?: any;
  institution?: any;
  assignedTech?: any;
  corroborations: Array<{ id: string; userId: string; notes?: string; createdAt: string; user?: any }>;
  repairRecord?: {
    id: string;
    technicianId: string;
    workDescription: string;
    partsReplaced: string[];
    evidenceMediaUrls: string[];
    evidenceHashSha256: string;
    completedAt: string;
    technician?: any;
  } | null;
  verificationRecord?: {
    id: string;
    verifierId: string;
    isRestored: boolean;
    waterFlowVideoUrl?: string;
    flowRateLitersPerMin?: number | null;
    verifierLatitude: number;
    verifierLongitude: number;
    verificationNotes?: string;
    solanaTxSignature?: string;
    verifiedAt: string;
    verifier?: any;
  } | null;
  auditRecords: Array<{
    id: string;
    action: string;
    actorId?: string;
    actorName?: string;
    details?: string;
    createdAt: string;
    actor?: any;
  }>;
  fundingEscrow?: MockEscrow | null;
}

// Pre-computed bcrypt hash for 'WaterPass2026!'
const DEFAULT_HASH = bcrypt.hashSync('WaterPass2026!', 8);

const now = Date.now();
const oneHourAgo = new Date(now - 3600000).toISOString();
const twelveHoursAgo = new Date(now - 43200000).toISOString();
const oneDayAgo = new Date(now - 86400000).toISOString();
const twoDaysAgo = new Date(now - 172800000).toISOString();
const threeDaysAgo = new Date(now - 259200000).toISOString();

export class MockDataStore {
  users: MockUser[] = [
    {
      id: 'usr-citizen-01',
      email: 'chala@ambo.et',
      passwordHash: DEFAULT_HASH,
      fullName: 'Chala Dibaba',
      role: 'CITIZEN',
      phone: '+251911223344',
    },
    {
      id: 'usr-citizen-02',
      email: 'almaz.citizen@ambo.et',
      passwordHash: DEFAULT_HASH,
      fullName: 'Almaz Bekele',
      role: 'CITIZEN',
      phone: '+251911998877',
    },
    {
      id: 'usr-citizen-03',
      email: 'tolosa.citizen@ambo.et',
      passwordHash: DEFAULT_HASH,
      fullName: 'Tolosa Geda',
      role: 'CITIZEN',
      phone: '+251911554433',
    },
    {
      id: 'usr-institution-01',
      email: 'waterboard@ambo.gov.et',
      passwordHash: DEFAULT_HASH,
      fullName: 'Ambo Water & Energy Bureau',
      role: 'INSTITUTION',
      organizationId: 'org-ambo-water',
    },
    {
      id: 'usr-tech-01',
      email: 'desta.tech@ambo.et',
      passwordHash: DEFAULT_HASH,
      fullName: 'Desta Alemayehu (Certified Pump Tech)',
      role: 'TECHNICIAN',
      phone: '+251922334455',
    },
    {
      id: 'usr-verifier-01',
      email: 'meron.verifier@waterwitness.org',
      passwordHash: DEFAULT_HASH,
      fullName: 'Meron Tadesse (Independent Field Auditor)',
      role: 'VERIFIER',
      phone: '+251933445566',
    },
    {
      id: 'usr-funder-01',
      email: 'grants@oromia-waterfund.org',
      passwordHash: DEFAULT_HASH,
      fullName: 'Oromia Rural Water Restoration Fund',
      role: 'FUNDER',
    },
    {
      id: 'usr-admin-01',
      email: 'admin@furma.et',
      passwordHash: DEFAULT_HASH,
      fullName: 'FURMA Platform Administrator',
      role: 'ADMIN',
    },
  ];

  waterPoints: MockWaterPoint[] = [
    {
      id: 'wp-am-01',
      name: 'Ambo Kebele 02 Community Well',
      code: 'WP-ETH-AM-002',
      region: 'Oromia',
      woreda: 'Ambo',
      kebele: 'Kebele 02',
      latitude: 8.9806,
      longitude: 37.8532,
      hardwareType: 'Afridev Handpump',
      functionalState: 'NON_FUNCTIONAL',
      organizationId: 'org-ambo-water',
      createdAt: threeDaysAgo,
      updatedAt: oneHourAgo,
    },
    {
      id: 'wp-am-02',
      name: 'Ambo Senkele Spring Catchment',
      code: 'WP-ETH-AM-003',
      region: 'Oromia',
      woreda: 'Ambo',
      kebele: 'Senkele 01',
      latitude: 8.9812,
      longitude: 37.854,
      hardwareType: 'Gravity Flow Pipe Scheme',
      functionalState: 'FUNCTIONAL',
      organizationId: 'org-ambo-water',
      createdAt: threeDaysAgo,
      updatedAt: twelveHoursAgo,
    },
    {
      id: 'wp-am-03',
      name: 'Ambo Market Solar Water Kiosk',
      code: 'WP-ETH-AM-004',
      region: 'Oromia',
      woreda: 'Ambo',
      kebele: 'Market Square',
      latitude: 8.983,
      longitude: 37.856,
      hardwareType: 'Solar Submersible Pump',
      functionalState: 'NON_FUNCTIONAL',
      organizationId: 'org-ambo-water',
      createdAt: threeDaysAgo,
      updatedAt: oneDayAgo,
    },
  ];

  incidents: MockIncident[] = [
    {
      id: 'inc-ambo-001',
      ticketNumber: 'FURMA-2026-001',
      waterPointId: 'wp-am-01',
      reporterId: 'usr-citizen-01',
      institutionId: 'org-ambo-water',
      assignedTechId: 'usr-tech-01',
      status: 'REPAIR_CLAIMED',
      description: 'Pump handle snapped and cylinder seal leaking. 1,200 residents relying on shallow creek.',
      breakageCategory: 'PUMP_FAILURE',
      evidenceMediaUrls: ['/assets/evidence/broken-handle.jpg'],
      createdAt: twoDaysAgo,
      updatedAt: oneHourAgo,
      corroborations: [
        { id: 'cor-01', userId: 'usr-citizen-02', notes: 'Confirmed completely dry tap', createdAt: twoDaysAgo },
        { id: 'cor-02', userId: 'usr-citizen-03', notes: 'Handle broken in half', createdAt: twoDaysAgo },
      ],
      repairRecord: {
        id: 'rep-01',
        technicianId: 'usr-tech-01',
        workDescription: 'Replaced leather cup seals, adjusted connecting rods, and welded reinforced steel handle.',
        partsReplaced: ['Afridev U-Seal 63.5mm', 'Fulcrum Bobbin', 'Reinforced Handle Arm'],
        evidenceMediaUrls: ['/assets/evidence/repaired-cylinder.jpg', '/assets/evidence/parts-receipt.jpg'],
        evidenceHashSha256: '9f83c605d4a6f23820d49be0d771804b778cc05ee6e76d90b1e4a8f09d73d2a7',
        completedAt: oneHourAgo,
      },
      fundingEscrow: {
        id: 'esc-ambo-001',
        incidentId: 'inc-ambo-001',
        funderName: 'Oromia Rural Water Restoration Fund',
        amountSol: 25.0,
        status: 'HELD',
        conditionsMet: false,
        createdAt: twoDaysAgo,
        updatedAt: twoDaysAgo,
      },
      auditRecords: [
        { id: 'aud-1', action: 'REPORTED', actorId: 'usr-citizen-01', actorName: 'Chala Dibaba', details: 'Broken pump handle and dry borehole', createdAt: twoDaysAgo },
        { id: 'aud-2', action: 'CORROBORATED', actorName: 'Almaz Bekele + 1 other', details: '2 community residents confirmed zero flow', createdAt: twoDaysAgo },
        { id: 'aud-3', action: 'ACCEPTED', actorName: 'Ambo Water & Energy Bureau', details: 'Institution formally accepted responsibility with 48h SLA', createdAt: oneDayAgo },
        { id: 'aud-4', action: 'ASSIGNED', actorName: 'Ambo Water & Energy Bureau', details: 'Dispatched work order to technician Desta Alemayehu', createdAt: oneDayAgo },
        { id: 'aud-5', action: 'REPAIR_CLAIMED', actorId: 'usr-tech-01', actorName: 'Desta Alemayehu (Certified Pump Tech)', details: 'Technician claimed repair: replaced U-Seal and handle. Awaiting independent verification.', createdAt: oneHourAgo },
      ],
    },
    {
      id: 'inc-ambo-002',
      ticketNumber: 'FURMA-2026-002',
      waterPointId: 'wp-am-02',
      reporterId: 'usr-citizen-02',
      institutionId: 'org-ambo-water',
      assignedTechId: 'usr-tech-01',
      status: 'VERIFIED',
      description: 'Main distribution valve seized and pipeline coupling cracked, cutting off water supply to 850 villagers.',
      breakageCategory: 'PIPE_LEAK',
      evidenceMediaUrls: ['/assets/evidence/broken-handle.jpg'],
      createdAt: threeDaysAgo,
      updatedAt: twelveHoursAgo,
      corroborations: [],
      repairRecord: {
        id: 'rep-02',
        technicianId: 'usr-tech-01',
        workDescription: 'Replaced 2-inch gate valve, installed high-pressure compression coupling, and flushed sediment lines.',
        partsReplaced: ['2" Brass Gate Valve', 'HDPE Compression Coupling 63mm', 'Teflon Sealing Tape'],
        evidenceMediaUrls: ['/assets/evidence/repaired-cylinder.jpg'],
        evidenceHashSha256: 'a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0',
        completedAt: oneDayAgo,
      },
      verificationRecord: {
        id: 'ver-02',
        verifierId: 'usr-verifier-01',
        isRestored: true,
        waterFlowVideoUrl: '/assets/evidence/continuous-flow-60s.mp4',
        flowRateLitersPerMin: 15.2,
        verifierLatitude: 8.9812,
        verifierLongitude: 37.854,
        verificationNotes: 'Physical restoration confirmed on-site. Continuous clear water flowing at 15.2 L/min measured via 20L calibrated bucket test. Device GPS within 6 meters.',
        solanaTxSignature: '276E7k5AEu6hvz1R5FSbVtPyCnAoy4emsBfghBykchTqeByoDxtsX6c2BmVS85icCWiQrtGEiLsyPtuFyfBBHSjS',
        verifiedAt: twelveHoursAgo,
      },
      fundingEscrow: {
        id: 'esc-ambo-002',
        incidentId: 'inc-ambo-002',
        funderName: 'Oromia Rural Water Restoration Fund',
        amountSol: 15.0,
        status: 'RELEASED',
        conditionsMet: true,
        releaseTxSignature: '5J4mF3Zk9w8x...solana-escrow-disbursement',
        createdAt: threeDaysAgo,
        updatedAt: twelveHoursAgo,
      },
      auditRecords: [
        { id: 'aud-6', action: 'REPORTED', actorId: 'usr-citizen-02', actorName: 'Almaz Bekele', details: 'Spring line dry', createdAt: threeDaysAgo },
        { id: 'aud-7', action: 'ACCEPTED', actorName: 'Ambo Water & Energy Bureau', details: 'SLA committed: 72 hours', createdAt: twoDaysAgo },
        { id: 'aud-8', action: 'ASSIGNED', actorName: 'Ambo Water & Energy Bureau', details: 'Assigned to Desta Alemayehu', createdAt: twoDaysAgo },
        { id: 'aud-9', action: 'REPAIR_CLAIMED', actorId: 'usr-tech-01', actorName: 'Desta Alemayehu (Certified Pump Tech)', details: 'Valve and coupling replaced', createdAt: oneDayAgo },
        { id: 'aud-10', action: 'VERIFIED', actorId: 'usr-verifier-01', actorName: 'Meron Tadesse (Independent Field Auditor)', details: 'RESTORED: Water flowing at 15.2 L/min. Attested on Solana Devnet.', createdAt: twelveHoursAgo },
      ],
    },
    {
      id: 'inc-ambo-003',
      ticketNumber: 'FURMA-2026-003',
      waterPointId: 'wp-am-03',
      reporterId: 'usr-citizen-03',
      institutionId: 'org-ambo-water',
      assignedTechId: 'usr-tech-01',
      status: 'DISPUTED',
      description: 'Solar inverter trips constantly with fault code E-04; submersible pump fails to deliver water to market taps.',
      breakageCategory: 'ELECTRICAL',
      evidenceMediaUrls: ['/assets/evidence/broken-handle.jpg'],
      createdAt: twoDaysAgo,
      updatedAt: oneDayAgo,
      corroborations: [],
      repairRecord: {
        id: 'rep-03',
        technicianId: 'usr-tech-01',
        workDescription: 'Reset inverter circuit breaker and claimed pump restored.',
        partsReplaced: ['Inverter 20A DC Breaker'],
        evidenceMediaUrls: ['/assets/evidence/repaired-cylinder.jpg'],
        evidenceHashSha256: 'b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef01',
        completedAt: oneDayAgo,
      },
      verificationRecord: {
        id: 'ver-03',
        verifierId: 'usr-verifier-01',
        isRestored: false,
        waterFlowVideoUrl: '',
        flowRateLitersPerMin: 0,
        verifierLatitude: 8.983,
        verifierLongitude: 37.856,
        verificationNotes: 'REPAIR REJECTED / DISPUTED: Inverter trips immediately under load and pump motor draws zero water (0.0 L/min). Water is NOT flowing. Work order returned for complete pump inspection. Escrow locked.',
        verifiedAt: oneDayAgo,
      },
      fundingEscrow: {
        id: 'esc-ambo-003',
        incidentId: 'inc-ambo-003',
        funderName: 'Oromia Rural Water Restoration Fund',
        amountSol: 50.0,
        status: 'HELD',
        conditionsMet: false,
        createdAt: twoDaysAgo,
        updatedAt: twoDaysAgo,
      },
      auditRecords: [
        { id: 'aud-11', action: 'REPORTED', actorId: 'usr-citizen-03', actorName: 'Tolosa Geda', details: 'Market water kiosk dry', createdAt: twoDaysAgo },
        { id: 'aud-12', action: 'ACCEPTED', actorName: 'Ambo Water & Energy Bureau', details: 'Accepted', createdAt: twoDaysAgo },
        { id: 'aud-13', action: 'ASSIGNED', actorName: 'Ambo Water & Energy Bureau', details: 'Assigned to Desta Alemayehu', createdAt: twoDaysAgo },
        { id: 'aud-14', action: 'REPAIR_CLAIMED', actorId: 'usr-tech-01', actorName: 'Desta Alemayehu (Certified Pump Tech)', details: 'Claimed breaker reset', createdAt: oneDayAgo },
        { id: 'aud-15', action: 'DISPUTED', actorId: 'usr-verifier-01', actorName: 'Meron Tadesse (Independent Field Auditor)', details: 'REPAIR REJECTED: Inverter trips under load, 0 L/min flow. Water is NOT flowing. Funds locked.', createdAt: oneDayAgo },
      ],
    },
  ];

  // Helper methods
  findUserByEmail(email: string): MockUser | undefined {
    return this.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  findUserById(id: string): MockUser | undefined {
    return this.users.find((u) => u.id === id);
  }

  getFundingPools() {
    let totalCommitted = 0;
    let disbursed = 0;
    let held = 0;

    const formattedEscrows = this.incidents
      .filter((inc) => inc.fundingEscrow)
      .map((inc) => {
        const e = inc.fundingEscrow!;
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
            repairClaimSubmitted: !!inc.repairRecord,
            independentlyVerified: !!inc.verificationRecord?.isRestored,
            noOpenDisputes: inc.status !== 'DISPUTED',
          },
          releaseTxSignature: e.releaseTxSignature,
          createdAt: e.createdAt,
          releasedAt: e.status === 'RELEASED' ? e.updatedAt : undefined,
        };
      });

    return {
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
    };
  }

  getIncidentsFormatted() {
    return this.incidents.map((inc) => {
      const wp = this.waterPoints.find((w) => w.id === inc.waterPointId) || {
        id: inc.waterPointId,
        name: 'Ambo Water Point',
        code: 'WP-ETH-001',
        region: 'Oromia',
        woreda: 'Ambo',
        kebele: 'Kebele 01',
        latitude: 8.9806,
        longitude: 37.8532,
        hardwareType: 'Handpump',
        functionalState: 'NON_FUNCTIONAL',
      };

      const reporter = this.users.find((u) => u.id === inc.reporterId);
      const assignedTech = inc.assignedTechId ? this.users.find((u) => u.id === inc.assignedTechId) : null;

      return {
        id: inc.id,
        ticketNumber: inc.ticketNumber,
        waterPointId: inc.waterPointId,
        waterPointName: wp.name,
        waterPointCode: wp.code,
        region: wp.region,
        woreda: wp.woreda,
        kebele: wp.kebele,
        latitude: wp.latitude,
        longitude: wp.longitude,
        status: inc.status,
        description: inc.description,
        breakageCategory: inc.breakageCategory,
        evidenceMediaUrls: inc.evidenceMediaUrls,
        corroborationCount: inc.corroborations.length,
        createdAt: inc.createdAt,
        updatedAt: inc.updatedAt,
        reporter: {
          id: inc.reporterId,
          name: reporter?.fullName || 'Anonymous Reporter',
          role: reporter?.role || 'CITIZEN',
        },
        assignedTechnician: assignedTech
          ? {
              id: assignedTech.id,
              name: assignedTech.fullName,
              phone: assignedTech.phone,
            }
          : null,
        repairRecord: inc.repairRecord
          ? {
              id: inc.repairRecord.id,
              technicianId: inc.repairRecord.technicianId,
              technicianName:
                this.users.find((u) => u.id === inc.repairRecord!.technicianId)?.fullName || 'Certified Technician',
              workDescription: inc.repairRecord.workDescription,
              partsReplaced: inc.repairRecord.partsReplaced,
              evidenceMediaUrls: inc.repairRecord.evidenceMediaUrls,
              evidenceHashSha256: inc.repairRecord.evidenceHashSha256,
              completedAt: inc.repairRecord.completedAt,
            }
          : null,
        verificationRecord: inc.verificationRecord
          ? {
              id: inc.verificationRecord.id,
              verifierId: inc.verificationRecord.verifierId,
              verifierName:
                this.users.find((u) => u.id === inc.verificationRecord!.verifierId)?.fullName ||
                'Independent Field Verifier',
              isRestored: inc.verificationRecord.isRestored,
              waterFlowVideoUrl: inc.verificationRecord.waterFlowVideoUrl,
              flowRateLitersPerMin: inc.verificationRecord.flowRateLitersPerMin,
              verifierLatitude: inc.verificationRecord.verifierLatitude,
              verifierLongitude: inc.verificationRecord.verifierLongitude,
              verificationNotes: inc.verificationRecord.verificationNotes,
              solanaTxSignature: inc.verificationRecord.solanaTxSignature,
              verifiedAt: inc.verificationRecord.verifiedAt,
            }
          : null,
        auditTrail: inc.auditRecords.map((a) => ({
          id: a.id,
          action: a.action,
          actorName: a.actorName || (a.actorId ? this.users.find((u) => u.id === a.actorId)?.fullName : 'System'),
          details: a.details,
          timestamp: a.createdAt,
        })),
      };
    });
  }
}

// Global singleton for mock store
const globalForMock = globalThis as unknown as { mockStore: MockDataStore | undefined };
export const mockStore = globalForMock.mockStore ?? new MockDataStore();
globalForMock.mockStore = mockStore;

/**
 * Executes a database query with a strict serverless timeout (default 2500ms).
 * If the database is not configured, or if the query times out or fails,
 * safely falls back to the provided fallback generator.
 */
export async function safeDbQuery<T>(
  queryFn: () => Promise<T>,
  fallbackFn: () => T | Promise<T>,
  timeoutMs = 2500
): Promise<T> {
  if (!isDatabaseConfigured()) {
    return fallbackFn();
  }

  try {
    const result = await Promise.race([
      queryFn(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Database query timed out')), timeoutMs)
      ),
    ]);
    return result;
  } catch (err: any) {
    logger.warn(`Database query failed (${err?.message || err}). Falling back to resilient mock store.`);
    return fallbackFn();
  }
}
