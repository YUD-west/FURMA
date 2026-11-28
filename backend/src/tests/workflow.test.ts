import assert from 'assert';
import jwt from 'jsonwebtoken';
import app from '../server.js';
import http from 'http';
import { config } from '../config/index.js';
import { prisma } from '../db/prisma.js';
import { seedDatabase } from '../db/seed.js';

// Helper to make local requests to the test app instance
async function testRequest(
  server: http.Server,
  path: string,
  method: string = 'GET',
  body?: any,
  headers: Record<string, string> = {}
): Promise<{ status: number; data: any }> {
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 4000;

  const url = `http://localhost:${port}${path}`;
  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data: any = await response.json().catch(() => null);
  return { status: response.status, data };
}

async function runVerificationSuite() {
  console.log('\n======================================================');
  console.log('🧪 RUNNING FURMA RESTORATION & SECURITY SUITE (PERSISTENT PRISMA)');
  console.log('======================================================\n');

  // Ensure database is seeded with initial records
  await seedDatabase();

  // Start test server on dynamic port
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));

  try {
    // 1. Health check
    const health = await testRequest(server, '/health');
    assert.strictEqual(health.status, 200, 'Health check failed');
    assert.ok(health.data.database.includes('Prisma'), 'Database must be verified Prisma');
    console.log(`✅ Health check passed (Service is healthy, Database: ${health.data.database})`);

    // 2. Authentication Test
    const loginRes = await testRequest(server, '/api/v1/auth/login', 'POST', {
      email: 'chala@ambo.et',
      password: 'WaterPass2026!',
    });
    assert.strictEqual(loginRes.status, 200, 'Citizen login failed');
    assert.ok(loginRes.data.token, 'Token missing in login response');
    const citizenToken = loginRes.data.token;
    console.log('✅ Citizen authentication passed');

    // Tokens for all test roles
    const citizen2Token = jwt.sign(
      { id: 'usr-citizen-02', email: 'almaz.citizen@ambo.et', role: 'CITIZEN' },
      config.jwtSecret
    );
    const techToken = jwt.sign(
      { id: 'usr-tech-01', email: 'desta.tech@ambo.et', role: 'TECHNICIAN' },
      config.jwtSecret
    );
    const instToken = jwt.sign(
      { id: 'usr-institution-01', email: 'waterboard@ambo.gov.et', role: 'INSTITUTION' },
      config.jwtSecret
    );
    const verifierToken = jwt.sign(
      { id: 'usr-verifier-01', email: 'meron.verifier@waterwitness.org', role: 'VERIFIER' },
      config.jwtSecret
    );
    const funderToken = jwt.sign(
      { id: 'usr-funder-01', email: 'grants@oromia-waterfund.org', role: 'FUNDER' },
      config.jwtSecret
    );

    // 3. Step 1: Citizen reports broken water point
    const reportRes = await testRequest(
      server,
      '/api/v1/incidents',
      'POST',
      {
        waterPointId: 'wp-am-01',
        waterPointCode: 'WP-ETH-AM-002',
        waterPointName: 'Ambo Kebele 02 Community Well',
        description: 'Pump cylinder leaking and handle has completely detached.',
        breakageCategory: 'PUMP_FAILURE',
        evidenceMediaUrls: ['/assets/evidence/broken-handle.jpg'],
      },
      { Authorization: `Bearer ${citizenToken}` }
    );
    assert.strictEqual(reportRes.status, 201, 'Incident reporting failed');
    const incidentId = reportRes.data.data.id;
    assert.strictEqual(reportRes.data.data.status, 'REPORTED');
    console.log(`✅ Step 1: Incident reported successfully in DB [ID: ${incidentId}]`);

    // 4. Step 2: Community corroborates report (by distinct neighboring resident, not the reporter)
    const corrRes = await testRequest(
      server,
      `/api/v1/incidents/${incidentId}/corroborate`,
      'POST',
      { notes: 'Resident confirms water flow is 0.' },
      { Authorization: `Bearer ${citizen2Token}` }
    );
    assert.strictEqual(corrRes.status, 200, 'Corroboration failed');
    console.log('✅ Step 2: Community corroboration persisted in DB');

    // 5. Step 3: Institution accepts responsibility
    const acceptRes = await testRequest(
      server,
      `/api/v1/incidents/${incidentId}/accept`,
      'PATCH',
      { institutionName: 'Ambo Water & Energy Bureau' },
      { Authorization: `Bearer ${instToken}` }
    );
    assert.strictEqual(acceptRes.status, 200, 'Accept responsibility failed');
    assert.strictEqual(acceptRes.data.status, 'ACCEPTED');
    console.log('✅ Step 3: Institution accepted responsibility by name');

    // 6. Step 4: Institution assigns technician
    const assignRes = await testRequest(
      server,
      `/api/v1/incidents/${incidentId}/assign`,
      'PATCH',
      {
        technicianId: 'usr-tech-01',
        technicianName: 'Desta Alemayehu (Certified Pump Tech)',
      },
      { Authorization: `Bearer ${instToken}` }
    );
    assert.strictEqual(assignRes.status, 200, 'Technician assignment failed');
    assert.strictEqual(assignRes.data.status, 'ASSIGNED');
    console.log('✅ Step 4: Certified technician assigned in DB');

    // Step 4B: Water Point Code Resolution Test (Public code resolved to internal DB primary key)
    const codeReportRes = await testRequest(
      server,
      '/api/v1/incidents',
      'POST',
      {
        waterPointId: 'WP-ETH-AM-002', // Passing public code instead of internal ID
        description: 'Testing dynamic water point code resolution with over 10 characters description.',
        breakageCategory: 'PIPE_LEAK',
        evidenceMediaUrls: [],
      },
      { Authorization: `Bearer ${citizenToken}` }
    );
    assert.strictEqual(codeReportRes.status, 201, 'Water point code resolution failed');
    assert.strictEqual(codeReportRes.data.data.waterPointId, 'wp-am-01', 'Public code did not resolve to correct water point ID');
    console.log('✅ Water Point Code Resolution: Public code WP-ETH-AM-002 cleanly resolved to wp-am-01 in DB');

    // Step 4C: Technician Authorization Enforcement Test
    // An unauthorized technician (usr-tech-02) attempts to claim work order assigned to usr-tech-01 -> MUST RETURN 403!
    const unassignedTechToken = jwt.sign(
      { id: 'usr-tech-02', email: 'other.tech@ambo.et', role: 'TECHNICIAN' },
      config.jwtSecret
    );
    const unauthorizedClaimAttempt = await testRequest(
      server,
      '/api/v1/repairs',
      'POST',
      {
        incidentId,
        workDescription: 'Unauthorized tech attempting to steal claim.',
        partsReplaced: ['Fake seal'],
      },
      { Authorization: `Bearer ${unassignedTechToken}` }
    );
    assert.strictEqual(unauthorizedClaimAttempt.status, 403, 'Unauthorized technician claim was not blocked!');
    console.log('✅ Repair Authorization Enforced: Unassigned technician cannot claim work order (Returned 403 Forbidden)');

    // 7. Step 5: Technician submits repair claim
    const repairClaimRes = await testRequest(
      server,
      '/api/v1/repairs',
      'POST',
      {
        incidentId,
        workDescription: 'Replaced leather cup seal and welded handle arm.',
        partsReplaced: ['Afridev U-Seal 63.5mm', 'Fulcrum Bobbin'],
        evidenceMediaUrls: ['/assets/evidence/repaired-cylinder.jpg'],
      },
      { Authorization: `Bearer ${techToken}` }
    );
    assert.strictEqual(repairClaimRes.status, 201, 'Repair claim failed');
    assert.strictEqual(repairClaimRes.data.status, 'REPAIR_CLAIMED');
    assert.ok(repairClaimRes.data.repairEvidence.evidenceHashSha256, 'Missing evidence hash');
    console.log('✅ Step 5: Technician submitted repair claim (Status: REPAIR_CLAIMED)');

    // 8. CRITICAL ANTI-COLLUSION TEST:
    // Assigned technician attempts to verify their own repair -> MUST RETURN 403 FORBIDDEN!
    const techSelfVerifyAttempt = await testRequest(
      server,
      `/api/v1/verification/${incidentId}/verify`,
      'POST',
      {
        isRestored: true,
        waterFlowVideoUrl: '/assets/evidence/video.mp4',
        flowRateLitersPerMin: 14.5,
        verifierLatitude: 8.9806,
        verifierLongitude: 37.8532,
      },
      { Authorization: `Bearer ${techToken}` }
    );
    assert.strictEqual(techSelfVerifyAttempt.status, 403, 'Technician self-verification was not blocked!');
    console.log('✅ Anti-Collusion Invariant Enforced: Technician cannot verify own work (Returned 403 Forbidden)');

    // Managing institution attempts to verify own water point -> MUST RETURN 403 FORBIDDEN!
    const instSelfVerifyAttempt = await testRequest(
      server,
      `/api/v1/verification/${incidentId}/verify`,
      'POST',
      {
        isRestored: true,
        waterFlowVideoUrl: '/assets/evidence/video.mp4',
        flowRateLitersPerMin: 14.5,
        verifierLatitude: 8.9806,
        verifierLongitude: 37.8532,
      },
      { Authorization: `Bearer ${instToken}` }
    );
    assert.strictEqual(instSelfVerifyAttempt.status, 403, 'Institution self-verification was not blocked!');
    console.log('✅ Anti-Collusion Invariant Enforced: Managing institution cannot verify own asset (Returned 403 Forbidden)');

    // 9. Step 6: Independent authorized verifier confirms physical restoration
    const verifyRes = await testRequest(
      server,
      `/api/v1/verification/${incidentId}/verify`,
      'POST',
      {
        isRestored: true,
        waterFlowVideoUrl: '/assets/evidence/continuous-flow-60s.mp4',
        flowRateLitersPerMin: 15.2,
        verifierLatitude: 8.9806,
        verifierLongitude: 37.8532,
        notes: 'Continuous clear stream confirmed on-site. Flow test measured 15.2 L/min.',
      },
      { Authorization: `Bearer ${verifierToken}` }
    );
    assert.strictEqual(verifyRes.status, 200, 'Independent verification failed');
    assert.strictEqual(verifyRes.data.status, 'VERIFIED');
    assert.ok(verifyRes.data.solanaAttestation, 'Missing Solana attestation');
    assert.ok(verifyRes.data.solanaAttestation.signature, 'Missing Solana signature');
    assert.ok(!verifyRes.data.solanaAttestation.signature.startsWith('5J4mock'), 'Signature is a mock string');
    console.log(`✅ Step 6: Independent verifier confirmed physical restoration (Solana Sig: ${verifyRes.data.solanaAttestation.signature.slice(0, 16)}...)`);

    // 10. Step 7: Conditional milestone escrow release
    const newEscrowId = `esc-${incidentId}`;
    await prisma.fundingEscrow.create({
      data: {
        id: newEscrowId,
        incidentId,
        funderName: 'Oromia Rural Water Restoration Fund',
        amountSol: 25.0,
        status: 'HELD',
        conditionsMet: false,
      },
    });

    const escrowRes = await testRequest(
      server,
      `/api/v1/funding/escrow/${newEscrowId}/release`,
      'POST',
      undefined,
      { Authorization: `Bearer ${funderToken}` }
    );
    assert.strictEqual(escrowRes.status, 200, 'Escrow release failed');
    assert.strictEqual(escrowRes.data.escrow.status, 'RELEASED');
    assert.strictEqual(escrowRes.data.incident.status, 'CLOSED');
    assert.ok(escrowRes.data.escrow.releaseTxSignature, 'Missing escrow release transaction signature');
    assert.ok(!escrowRes.data.escrow.releaseTxSignature.includes('Verified8kP'), 'Release signature is hardcoded simulation');
    console.log(`✅ Step 7: Conditional escrow disbursed and incident marked CLOSED in DB (Sig: ${escrowRes.data.escrow.releaseTxSignature.slice(0, 16)}...)`);

    // =========================================================================
    // ADVERSARIAL SECURITY & ROLE-BASED ACCESS CONTROL (RBAC) BATTERY
    // =========================================================================
    console.log('\n--- 🛡️ RUNNING ADVERSARIAL RBAC & INVARIANT SECURITY AUDIT ---');

    // Adversarial 1: Unauthenticated request to release escrow MUST BE 401!
    const unauthEscrowRes = await testRequest(server, `/api/v1/funding/escrow/${newEscrowId}/release`, 'POST');
    assert.strictEqual(unauthEscrowRes.status, 401, 'Unauthenticated escrow release was not rejected with 401!');
    console.log('✅ RBAC Security: Unauthenticated escrow release blocked (Returned 401 Unauthorized)');

    // Adversarial 2: Citizen role attempting to release escrow MUST BE 403!
    const citizenEscrowRes = await testRequest(
      server,
      `/api/v1/funding/escrow/${newEscrowId}/release`,
      'POST',
      undefined,
      { Authorization: `Bearer ${citizenToken}` }
    );
    assert.strictEqual(citizenEscrowRes.status, 403, 'Citizen escrow release was not blocked with 403!');
    console.log('✅ RBAC Security: Citizen cannot release escrow funds (Returned 403 Forbidden)');

    // Adversarial 3: Citizen attempting to accept responsibility MUST BE 403!
    const citizenAcceptRes = await testRequest(
      server,
      `/api/v1/incidents/${incidentId}/accept`,
      'PATCH',
      { institutionName: 'Fake Citizen Org' },
      { Authorization: `Bearer ${citizenToken}` }
    );
    assert.strictEqual(citizenAcceptRes.status, 403, 'Citizen accepting responsibility was not blocked with 403!');
    console.log('✅ RBAC Security: Citizen cannot accept responsibility for water point (Returned 403 Forbidden)');

    // Adversarial 4: Technician attempting to dispatch/assign work orders MUST BE 403!
    const techAssignRes = await testRequest(
      server,
      `/api/v1/incidents/${incidentId}/assign`,
      'PATCH',
      { technicianId: 'usr-tech-01' },
      { Authorization: `Bearer ${techToken}` }
    );
    assert.strictEqual(techAssignRes.status, 403, 'Technician assigning work order was not blocked with 403!');
    console.log('✅ RBAC Security: Technician cannot dispatch/assign work orders (Returned 403 Forbidden)');

    // Adversarial 5: Invalid state transition - Attempting to verify an incident in REPORTED status MUST BE 400!
    const prematureVerifyRes = await testRequest(
      server,
      `/api/v1/verification/${codeReportRes.data.data.id}/verify`,
      'POST',
      { isRestored: true, waterFlowVideoUrl: '/fake.mp4', verifierLatitude: 8.98, verifierLongitude: 37.85 },
      { Authorization: `Bearer ${verifierToken}` }
    );
    assert.strictEqual(prematureVerifyRes.status, 400, 'Premature verification on REPORTED incident was not rejected with 400!');
    console.log('✅ State Machine Invariant: Cannot verify premature incident before repair (Returned 400 Bad Request)');

    // Adversarial 6: Non-existent water point reference MUST BE 404!
    const nonExistentWpRes = await testRequest(
      server,
      '/api/v1/incidents',
      'POST',
      {
        waterPointId: 'WP-FAKE-DOES-NOT-EXIST-999',
        description: 'Should fail with 404 error.',
        breakageCategory: 'PUMP_FAILURE',
        evidenceMediaUrls: [],
      },
      { Authorization: `Bearer ${citizenToken}` }
    );
    assert.strictEqual(nonExistentWpRes.status, 404, 'Non-existent water point was not rejected with 404!');
    console.log('✅ Database Integrity: Non-existent water point cleanly rejected (Returned 404 Not Found)');

    // Adversarial 7: ATOMIC ESCROW DOUBLE-SPEND CONCURRENCY RACE CONDITION TEST
    // Setup fresh incident and verified escrow
    const raceIncident = await prisma.incident.create({
      data: {
        ticketNumber: `RACE-${Date.now()}`,
        waterPointId: 'wp-am-01',
        reporterId: 'usr-citizen-01',
        status: 'VERIFIED',
        description: 'Testing concurrent double-spend race condition.',
      },
    });
    await prisma.verificationRecord.create({
      data: {
        incidentId: raceIncident.id,
        verifierId: 'usr-verifier-01',
        isRestored: true,
        verifierLatitude: 8.98,
        verifierLongitude: 37.85,
        waterFlowVideoUrl: '/flow.mp4',
      },
    });
    const raceEscrowId = `esc-race-${raceIncident.id}`;
    await prisma.fundingEscrow.create({
      data: {
        id: raceEscrowId,
        incidentId: raceIncident.id,
        funderName: 'Oromia Rural Water Restoration Fund',
        amountSol: 50.0,
        status: 'HELD',
        conditionsMet: true,
      },
    });

    // Fire TWO concurrent HTTP requests at the exact same millisecond!
    const [raceReqA, raceReqB] = await Promise.all([
      testRequest(server, `/api/v1/funding/escrow/${raceEscrowId}/release`, 'POST', undefined, { Authorization: `Bearer ${funderToken}` }),
      testRequest(server, `/api/v1/funding/escrow/${raceEscrowId}/release`, 'POST', undefined, { Authorization: `Bearer ${funderToken}` }),
    ]);

    const statuses = [raceReqA.status, raceReqB.status].sort();
    assert.deepStrictEqual(statuses, [200, 409], 'Atomic double-spend guard failed! Exactly one 200 and one 409 required.');
    console.log('✅ Concurrency & Anti-Double-Spend: Simultaneous duplicate release prevented (One 200 OK, One 409 Conflict)');

    // 11. Step 8: NOT REPAIRED / DISPUTED WORKFLOW & ESCROW LOCK ENFORCEMENT
    // Create an incident where technician claims repair, but water is NOT flowing
    const failedIncidentRes = await testRequest(
      server,
      '/api/v1/incidents',
      'POST',
      {
        waterPointId: 'wp-am-03',
        waterPointCode: 'WP-ETH-AM-004',
        waterPointName: 'Ambo Market Solar Water Kiosk',
        description: 'Solar pump inverter failure. Tap yields 0 water.',
        breakageCategory: 'ELECTRICAL',
      },
      { Authorization: `Bearer ${citizenToken}` }
    );
    const failedIncId = failedIncidentRes.data.data.id;

    await testRequest(server, `/api/v1/incidents/${failedIncId}/accept`, 'PATCH', { institutionName: 'Ambo Water & Energy Bureau' }, { Authorization: `Bearer ${instToken}` });
    await testRequest(server, `/api/v1/incidents/${failedIncId}/assign`, 'PATCH', { technicianId: 'usr-tech-01', technicianName: 'Desta Alemayehu' }, { Authorization: `Bearer ${instToken}` });
    await testRequest(server, '/api/v1/repairs', 'POST', { incidentId: failedIncId, workDescription: 'Reset inverter breaker', partsReplaced: ['Breaker 20A'] }, { Authorization: `Bearer ${techToken}` });

    // Verifier inspects on-site and finds water is NOT flowing (isRestored: false)
    const disputeRes = await testRequest(
      server,
      `/api/v1/verification/${failedIncId}/verify`,
      'POST',
      {
        isRestored: false,
        waterFlowVideoUrl: '/assets/evidence/dry-tap.mp4',
        flowRateLitersPerMin: 0,
        verifierLatitude: 8.9830,
        verifierLongitude: 37.8560,
        notes: 'Inspection failed: Inverter trips immediately and water flow is 0.0 L/min. Water is NOT flowing.',
      },
      { Authorization: `Bearer ${verifierToken}` }
    );
    assert.strictEqual(disputeRes.status, 200, 'Verification dispute logging failed');
    assert.strictEqual(disputeRes.data.status, 'DISPUTED');
    console.log('✅ Step 8A: Independent Verifier logged NOT REPAIRED outcome (Status: DISPUTED)');

    // Attempt to disburse escrow on DISPUTED incident -> MUST BE STRICTLY BLOCKED!
    const disputedEscrowId = `esc-disputed-${failedIncId}`;
    await prisma.fundingEscrow.create({
      data: {
        id: disputedEscrowId,
        incidentId: failedIncId,
        funderName: 'Oromia Rural Water Restoration Fund',
        amountSol: 15.0,
        status: 'HELD',
        conditionsMet: false,
      },
    });

    const blockedEscrowRes = await testRequest(
      server,
      `/api/v1/funding/escrow/${disputedEscrowId}/release`,
      'POST',
      undefined,
      { Authorization: `Bearer ${funderToken}` }
    );
    assert.strictEqual(blockedEscrowRes.status, 400, 'Escrow release was not blocked for DISPUTED incident!');
    assert.ok(blockedEscrowRes.data.error.includes('Funding Release Blocked'), 'Expected funding release blocked error message');
    console.log('✅ Step 8B: Escrow disbursement strictly locked for NOT REPAIRED / DISPUTED incident (Returned 400 Bad Request)');

    // Citizen Dispute Feedback Action test
    const citizenDisputeRes = await testRequest(
      server,
      `/api/v1/incidents/${failedIncId}/dispute`,
      'POST',
      { notes: 'Community resident confirmed water is still not flowing from the tap.' },
      { Authorization: `Bearer ${citizenToken}` }
    );
    assert.strictEqual(citizenDisputeRes.status, 200, 'Citizen dispute feedback failed');
    assert.strictEqual(citizenDisputeRes.data.status, 'DISPUTED');
    console.log('✅ Step 8C: Citizen direct community dispute feedback logged and persisted');

    // =========================================================================
    // ADDITIONAL ADVERSARIAL VERIFICATION BATTERY
    // =========================================================================

    // Adversarial 8: Water Point Registration RBAC & Geographic Validation
    const unauthWpRes = await testRequest(server, '/api/v1/water-points', 'POST', {
      name: 'Rogue Water Point',
      code: 'WP-ROGUE-001',
      region: 'Oromia',
      woreda: 'Ambo',
      kebele: 'Kebele 01',
      latitude: 8.98,
      longitude: 37.85,
      hardwareType: 'Handpump',
    });
    assert.strictEqual(unauthWpRes.status, 401, 'Unauthenticated water point creation was not blocked with 401!');
    console.log('✅ RBAC Security: Unauthenticated water point creation blocked (Returned 401 Unauthorized)');

    const citizenWpRes = await testRequest(
      server,
      '/api/v1/water-points',
      'POST',
      {
        name: 'Citizen Water Point',
        code: 'WP-CITIZEN-001',
        region: 'Oromia',
        woreda: 'Ambo',
        kebele: 'Kebele 01',
        latitude: 8.98,
        longitude: 37.85,
        hardwareType: 'Handpump',
      },
      { Authorization: `Bearer ${citizenToken}` }
    );
    assert.strictEqual(citizenWpRes.status, 403, 'Citizen water point creation was not blocked with 403!');
    console.log('✅ RBAC Security: Citizen cannot register water points (Returned 403 Forbidden)');

    const invalidGeoWpRes = await testRequest(
      server,
      '/api/v1/water-points',
      'POST',
      {
        name: 'Out of Bounds Water Point',
        code: 'WP-OUT-OF-BOUNDS-001',
        region: 'Oromia',
        woreda: 'Ambo',
        kebele: 'Kebele 01',
        latitude: 45.0, // Clearly outside Ethiopia
        longitude: 37.85,
        hardwareType: 'Handpump',
      },
      { Authorization: `Bearer ${instToken}` }
    );
    assert.strictEqual(invalidGeoWpRes.status, 400, 'Out of bounds water point was not blocked with 400!');
    console.log('✅ Geographic Invariant: Water point outside Ethiopia boundary rejected (Returned 400 Bad Request)');

    const validWpRes = await testRequest(
      server,
      '/api/v1/water-points',
      'POST',
      {
        name: 'Ambo Verified Borehole',
        code: `WP-ETH-AM-${Date.now()}`,
        region: 'Oromia',
        woreda: 'Ambo',
        kebele: 'Kebele 03',
        latitude: 8.985,
        longitude: 37.855,
        hardwareType: 'India Mark II Handpump',
        functionalState: 'FUNCTIONAL',
      },
      { Authorization: `Bearer ${instToken}` }
    );
    assert.strictEqual(validWpRes.status, 201, 'Institution water point registration failed!');
    console.log('✅ Water Infrastructure: Institution registered valid water point with boundary validation (201 Created)');

    // Adversarial 9: Anti-Collusion: Reporting citizen cannot corroborate own report
    const selfCorroborateRes = await testRequest(
      server,
      `/api/v1/incidents/${incidentId}/corroborate`,
      'POST',
      { notes: 'Reporting citizen attempting to corroborate own issue' },
      { Authorization: `Bearer ${citizenToken}` }
    );
    assert.strictEqual(selfCorroborateRes.status, 403, 'Reporting citizen self-corroboration was not blocked with 403!');
    console.log('✅ Anti-Collusion Invariant: Citizen cannot corroborate own report (Returned 403 Forbidden)');

    // Adversarial 10: Anti-Collusion: Reporting citizen cannot act as independent verifier
    const repairClaimedIncident = await prisma.incident.create({
      data: {
        ticketNumber: `CLAIMED-${Date.now()}`,
        waterPointId: 'wp-am-01',
        reporterId: 'usr-citizen-01',
        assignedTechId: 'usr-tech-01',
        status: 'REPAIR_CLAIMED',
        description: 'Water pump repair claimed, testing verification invariants.',
      },
    });

    const reporterAsVerifierToken = jwt.sign(
      { id: 'usr-citizen-01', email: 'chala@ambo.et', role: 'VERIFIER' },
      config.jwtSecret
    );
    const selfVerifyRes = await testRequest(
      server,
      `/api/v1/verification/${repairClaimedIncident.id}/verify`,
      'POST',
      {
        isRestored: true,
        waterFlowVideoUrl: '/assets/evidence/flow.mp4',
        flowRateLitersPerMin: 12.0,
        verifierLatitude: 8.9806,
        verifierLongitude: 37.8532,
      },
      { Authorization: `Bearer ${reporterAsVerifierToken}` }
    );
    assert.strictEqual(selfVerifyRes.status, 403, 'Reporting citizen verifying own report was not blocked with 403!');
    console.log('✅ Anti-Collusion Invariant: Reporting citizen cannot verify own report (Returned 403 Forbidden)');

    // Adversarial 11: Physical Restoration Invariant: isRestored true with 0 flow rate rejected
    const zeroFlowVerifyRes = await testRequest(
      server,
      `/api/v1/verification/${repairClaimedIncident.id}/verify`,
      'POST',
      {
        isRestored: true,
        waterFlowVideoUrl: '/assets/evidence/flow.mp4',
        flowRateLitersPerMin: 0, // Contradictory: Restored but 0 flow!
        verifierLatitude: 8.9806,
        verifierLongitude: 37.8532,
      },
      { Authorization: `Bearer ${verifierToken}` }
    );
    assert.strictEqual(zeroFlowVerifyRes.status, 400, 'Restored with 0 flow rate was not rejected with 400!');
    console.log('✅ Physical Invariant: Verification claiming restored with 0 L/min flow rate rejected (Returned 400 Bad Request)');

    // Adversarial 12: Geographic Invariant: Verifier outside Ethiopia rejected
    const outOfBoundsVerifierRes = await testRequest(
      server,
      `/api/v1/verification/${repairClaimedIncident.id}/verify`,
      'POST',
      {
        isRestored: true,
        waterFlowVideoUrl: '/assets/evidence/flow.mp4',
        flowRateLitersPerMin: 14.5,
        verifierLatitude: 51.5074, // London UK
        verifierLongitude: -0.1278,
      },
      { Authorization: `Bearer ${verifierToken}` }
    );
    assert.strictEqual(outOfBoundsVerifierRes.status, 400, 'Verifier outside Ethiopia was not rejected with 400!');
    console.log('✅ Geographic Invariant: Verifier GPS outside Ethiopia rejected (Returned 400 Bad Request)');

    // Adversarial 13: Escrow Precondition Invariant: Cannot release escrow on unverified status
    const unverifiedIncident = await prisma.incident.create({
      data: {
        ticketNumber: `PREMATURE-${Date.now()}`,
        waterPointId: 'wp-am-01',
        reporterId: 'usr-citizen-01',
        status: 'ASSIGNED',
        description: 'Testing premature escrow release.',
      },
    });
    const prematureEscrowId = `esc-premature-${unverifiedIncident.id}`;
    await prisma.fundingEscrow.create({
      data: {
        id: prematureEscrowId,
        incidentId: unverifiedIncident.id,
        funderName: 'Oromia Rural Water Restoration Fund',
        amountSol: 25.0,
        status: 'HELD',
        conditionsMet: false,
      },
    });
    const prematureEscrowRes = await testRequest(
      server,
      `/api/v1/funding/escrow/${prematureEscrowId}/release`,
      'POST',
      undefined,
      { Authorization: `Bearer ${funderToken}` }
    );
    assert.strictEqual(prematureEscrowRes.status, 400, 'Premature escrow release on ASSIGNED incident was not blocked with 400!');
    console.log('✅ Escrow State Invariant: Premature escrow release on non-VERIFIED incident blocked (Returned 400 Bad Request)');

    console.log('\n======================================================');
    console.log('🎉 ALL 20 RESTORATION, SECURITY & ADVERSARIAL TESTS PASSED (SQLITE PERSISTENT)');
    console.log('======================================================\n');
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

runVerificationSuite().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
