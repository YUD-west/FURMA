import { execSync } from 'child_process';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma.js';
import { logger } from '../utils/logger.js';

export async function seedDatabase() {
  try {
    const userCount = await prisma.user.count();
    if (userCount > 0) {
      logger.info('Database already contains records. Skipping seed.');
      return;
    }
  } catch (err: any) {
    if (err?.code === 'P2021' || err?.message?.includes('does not exist')) {
      logger.info('Database tables not found. Automatically synchronizing Prisma schema via db push...');
      try {
        execSync('npx prisma db push --skip-generate', { stdio: 'pipe' });
      } catch (pushErr: any) {
        logger.warn('Schema sync warning, continuing:', pushErr.message);
      }
    } else {
      throw err;
    }
  }

  logger.info('Seeding initial production data into SQLite database...');

  // 1. Create Organization
  const org = await prisma.organization.create({
    data: {
      id: 'org-ambo-water',
      name: 'Ambo Water & Energy Bureau',
      region: 'Oromia',
      woreda: 'Ambo',
      contactInfo: '+251-11-236-0101',
    },
  });

  const defaultPasswordHash = await bcrypt.hash('WaterPass2026!', 10);

  // 2. Create Users
  const citizen = await prisma.user.create({
    data: {
      id: 'usr-citizen-01',
      email: 'chala@ambo.et',
      passwordHash: defaultPasswordHash,
      fullName: 'Chala Dibaba',
      role: 'CITIZEN',
      phone: '+251911223344',
    },
  });

  const citizen2 = await prisma.user.create({
    data: {
      id: 'usr-citizen-02',
      email: 'almaz.citizen@ambo.et',
      passwordHash: defaultPasswordHash,
      fullName: 'Almaz Bekele',
      role: 'CITIZEN',
      phone: '+251911998877',
    },
  });

  const citizen3 = await prisma.user.create({
    data: {
      id: 'usr-citizen-03',
      email: 'tolosa.citizen@ambo.et',
      passwordHash: defaultPasswordHash,
      fullName: 'Tolosa Geda',
      role: 'CITIZEN',
      phone: '+251911554433',
    },
  });

  const institution = await prisma.user.create({
    data: {
      id: 'usr-institution-01',
      email: 'waterboard@ambo.gov.et',
      passwordHash: defaultPasswordHash,
      fullName: 'Ambo Water & Energy Bureau',
      role: 'INSTITUTION',
      organizationId: org.id,
    },
  });

  const tech = await prisma.user.create({
    data: {
      id: 'usr-tech-01',
      email: 'desta.tech@ambo.et',
      passwordHash: defaultPasswordHash,
      fullName: 'Desta Alemayehu (Certified Pump Tech)',
      role: 'TECHNICIAN',
      phone: '+251922334455',
    },
  });

  const verifier = await prisma.user.create({
    data: {
      id: 'usr-verifier-01',
      email: 'meron.verifier@waterwitness.org',
      passwordHash: defaultPasswordHash,
      fullName: 'Meron Tadesse (Independent Field Auditor)',
      role: 'VERIFIER',
      phone: '+251933445566',
    },
  });

  const funder = await prisma.user.create({
    data: {
      id: 'usr-funder-01',
      email: 'grants@oromia-waterfund.org',
      passwordHash: defaultPasswordHash,
      fullName: 'Oromia Rural Water Restoration Fund',
      role: 'FUNDER',
    },
  });

  const admin = await prisma.user.create({
    data: {
      id: 'usr-admin-01',
      email: 'admin@furma.et',
      passwordHash: defaultPasswordHash,
      fullName: 'FURMA Platform Administrator',
      role: 'ADMIN',
    },
  });

  // 3. Create Water Points
  const wp1 = await prisma.waterPoint.create({
    data: {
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
      organizationId: org.id,
    },
  });

  const wp2 = await prisma.waterPoint.create({
    data: {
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
      organizationId: org.id,
    },
  });

  const wp3 = await prisma.waterPoint.create({
    data: {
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
      organizationId: org.id,
    },
  });

  // 4. Create Incidents
  // Incident 1: REPAIR_CLAIMED (ready for verification)
  const inc1 = await prisma.incident.create({
    data: {
      id: 'inc-ambo-001',
      ticketNumber: 'FURMA-2026-001',
      waterPointId: wp1.id,
      reporterId: citizen.id,
      institutionId: org.id,
      assignedTechId: tech.id,
      status: 'REPAIR_CLAIMED',
      description: 'Pump handle snapped and cylinder seal leaking. 1,200 residents relying on shallow creek.',
      breakageCategory: 'PUMP_FAILURE',
      evidenceMediaUrls: JSON.stringify(['/assets/evidence/broken-handle.jpg']),
      createdAt: new Date(Date.now() - 172800000),
      updatedAt: new Date(Date.now() - 3600000),
      repairRecord: {
        create: {
          technicianId: tech.id,
          workDescription: 'Replaced leather cup seals, adjusted connecting rods, and welded reinforced steel handle.',
          partsReplaced: JSON.stringify(['Afridev U-Seal 63.5mm', 'Fulcrum Bobbin', 'Reinforced Handle Arm']),
          evidenceMediaUrls: JSON.stringify(['/assets/evidence/repaired-cylinder.jpg', '/assets/evidence/parts-receipt.jpg']),
          evidenceHashSha256: '9f83c605d4a6f23820d49be0d771804b778cc05ee6e76d90b1e4a8f09d73d2a7',
          completedAt: new Date(Date.now() - 3600000),
        },
      },
      fundingEscrow: {
        create: {
          id: 'esc-ambo-001',
          funderName: 'Oromia Rural Water Restoration Fund',
          amountSol: 25.0,
          status: 'HELD',
          conditionsMet: false,
        },
      },
      corroborations: {
        create: [
          { userId: citizen2.id, notes: 'Confirmed completely dry tap' },
          { userId: citizen3.id, notes: 'Handle broken in half' },
        ],
      },
      auditRecords: {
        create: [
          { action: 'REPORTED', actorId: citizen.id, actorName: citizen.fullName, details: 'Broken pump handle and dry borehole' },
          { action: 'CORROBORATED', actorName: 'Almaz Bekele + 1 other', details: '2 community residents confirmed zero flow' },
          { action: 'ACCEPTED', actorName: org.name, details: 'Institution formally accepted responsibility with 48h SLA' },
          { action: 'ASSIGNED', actorName: org.name, details: 'Dispatched work order to technician Desta Alemayehu' },
          { action: 'REPAIR_CLAIMED', actorId: tech.id, actorName: tech.fullName, details: 'Technician claimed repair: replaced U-Seal and handle. Awaiting independent verification.' },
        ],
      },
    },
  });

  // Incident 2: VERIFIED
  const inc2 = await prisma.incident.create({
    data: {
      id: 'inc-ambo-002',
      ticketNumber: 'FURMA-2026-002',
      waterPointId: wp2.id,
      reporterId: citizen2.id,
      institutionId: org.id,
      assignedTechId: tech.id,
      status: 'VERIFIED',
      description: 'Main distribution valve seized and pipeline coupling cracked, cutting off water supply to 850 villagers.',
      breakageCategory: 'PIPE_LEAK',
      evidenceMediaUrls: JSON.stringify(['/assets/evidence/broken-handle.jpg']),
      createdAt: new Date(Date.now() - 300000000),
      updatedAt: new Date(Date.now() - 43200000),
      repairRecord: {
        create: {
          technicianId: tech.id,
          workDescription: 'Replaced 2-inch gate valve, installed high-pressure compression coupling, and flushed sediment lines.',
          partsReplaced: JSON.stringify(['2" Brass Gate Valve', 'HDPE Compression Coupling 63mm', 'Teflon Sealing Tape']),
          evidenceMediaUrls: JSON.stringify(['/assets/evidence/repaired-cylinder.jpg']),
          evidenceHashSha256: 'a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0',
          completedAt: new Date(Date.now() - 86400000),
        },
      },
      verificationRecord: {
        create: {
          verifierId: verifier.id,
          isRestored: true,
          waterFlowVideoUrl: '/assets/evidence/continuous-flow-60s.mp4',
          flowRateLitersPerMin: 15.2,
          verifierLatitude: 8.9812,
          verifierLongitude: 37.854,
          verificationNotes: 'Physical restoration confirmed on-site. Continuous clear water flowing at 15.2 L/min measured via 20L calibrated bucket test. Device GPS within 6 meters.',
          solanaTxSignature: '276E7k5AEu6hvz1R5FSbVtPyCnAoy4emsBfghBykchTqeByoDxtsX6c2BmVS85icCWiQrtGEiLsyPtuFyfBBHSjS',
          verifiedAt: new Date(Date.now() - 43200000),
        },
      },
      auditRecords: {
        create: [
          { action: 'REPORTED', actorId: citizen2.id, actorName: citizen2.fullName, details: 'Spring line dry' },
          { action: 'ACCEPTED', actorName: org.name, details: 'SLA committed: 72 hours' },
          { action: 'ASSIGNED', actorName: org.name, details: 'Assigned to Desta Alemayehu' },
          { action: 'REPAIR_CLAIMED', actorId: tech.id, actorName: tech.fullName, details: 'Valve and coupling replaced' },
          { action: 'VERIFIED', actorId: verifier.id, actorName: verifier.fullName, details: 'RESTORED: Water flowing at 15.2 L/min. Attested on Solana Devnet.' },
        ],
      },
    },
  });

  // Incident 3: DISPUTED
  const inc3 = await prisma.incident.create({
    data: {
      id: 'inc-ambo-003',
      ticketNumber: 'FURMA-2026-003',
      waterPointId: wp3.id,
      reporterId: citizen3.id,
      institutionId: org.id,
      assignedTechId: tech.id,
      status: 'DISPUTED',
      description: 'Solar inverter trips constantly with fault code E-04; submersible pump fails to deliver water to market taps.',
      breakageCategory: 'ELECTRICAL',
      evidenceMediaUrls: JSON.stringify(['/assets/evidence/broken-handle.jpg']),
      createdAt: new Date(Date.now() - 200000000),
      updatedAt: new Date(Date.now() - 18000000),
      repairRecord: {
        create: {
          technicianId: tech.id,
          workDescription: 'Reset inverter circuit breaker and claimed pump restored.',
          partsReplaced: JSON.stringify(['Inverter 20A DC Breaker']),
          evidenceMediaUrls: JSON.stringify(['/assets/evidence/repaired-cylinder.jpg']),
          evidenceHashSha256: 'b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef01',
          completedAt: new Date(Date.now() - 50000000),
        },
      },
      verificationRecord: {
        create: {
          verifierId: verifier.id,
          isRestored: false,
          waterFlowVideoUrl: '',
          flowRateLitersPerMin: 0,
          verifierLatitude: 8.983,
          verifierLongitude: 37.856,
          verificationNotes: 'REPAIR REJECTED / DISPUTED: Inverter trips immediately under load and pump motor draws zero water (0.0 L/min). Water is NOT flowing. Work order returned for complete pump inspection. Escrow locked.',
          verifiedAt: new Date(Date.now() - 18000000),
        },
      },
      auditRecords: {
        create: [
          { action: 'REPORTED', actorId: citizen3.id, actorName: citizen3.fullName, details: 'Market water kiosk dry' },
          { action: 'ACCEPTED', actorName: org.name },
          { action: 'ASSIGNED', actorName: org.name, details: 'Assigned to Desta Alemayehu' },
          { action: 'REPAIR_CLAIMED', actorId: tech.id, actorName: tech.fullName, details: 'Claimed breaker reset' },
          { action: 'DISPUTED', actorId: verifier.id, actorName: verifier.fullName, details: 'REPAIR REJECTED: Inverter trips under load, 0 L/min flow. Water is NOT flowing. Funds locked.' },
        ],
      },
    },
  });

    logger.info('Database seeded successfully with users, water points, and incidents.');
}

// Standalone execution support: npx tsx src/db/seed.ts or npm run db:seed
if (process.argv.includes('--run-seed') || process.argv[1]?.replace(/\\/g, '/').includes('src/db/seed')) {
  seedDatabase()
    .then(() => {
      logger.info('Database seeding completed successfully.');
      process.exit(0);
    })
    .catch((err) => {
      logger.error('Database seeding failed:', err);
      process.exit(1);
    });
}
