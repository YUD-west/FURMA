import assert from 'assert';
import jwt from 'jsonwebtoken';
import app from '../server.js';
import http from 'http';
import { config } from '../config/index.js';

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
  console.log('🧪 RUNNING FURMA RESTORATION & SECURITY SUITE');
  console.log('======================================================\n');

  // Start test server on dynamic port
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));

  try {
    // 1. Health check
    const health = await testRequest(server, '/health');
    assert.strictEqual(health.status, 200, 'Health check failed');
    console.log('✅ Health check passed (Service is healthy)');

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
    console.log(`✅ Step 1: Incident reported successfully [ID: ${incidentId}]`);

    // 4. Step 2: Community corroborates report
    const corrRes = await testRequest(
      server,
      `/api/v1/incidents/${incidentId}/corroborate`,
      'POST',
      { notes: 'Resident confirms water flow is 0.' },
      { Authorization: `Bearer ${citizenToken}` }
    );
    assert.strictEqual(corrRes.status, 200, 'Corroboration failed');
    console.log('✅ Step 2: Community corroboration logged');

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
    console.log('✅ Step 4: Certified technician assigned');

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
    console.log('✅ Step 6: Independent verifier confirmed physical restoration (Status: VERIFIED)');

    // 10. Step 7: Conditional milestone escrow release
    const { escrowDatabase } = await import('../modules/funding/funding.controller.js');
    const newEscrowId = `esc-${incidentId}`;
    escrowDatabase.push({
      id: newEscrowId,
      incidentId,
      funderName: 'Oromia Rural Water Restoration Fund',
      amountSol: 25.0,
      status: 'HELD',
      conditions: {
        repairClaimSubmitted: true,
        independentlyVerified: true,
        noOpenDisputes: true,
      },
      createdAt: new Date().toISOString(),
    });

    const escrowRes = await testRequest(
      server,
      `/api/v1/funding/escrow/${newEscrowId}/release`,
      'POST'
    );
    assert.strictEqual(escrowRes.status, 200, 'Escrow release failed');
    assert.strictEqual(escrowRes.data.escrow.status, 'RELEASED');
    assert.strictEqual(escrowRes.data.incident.status, 'CLOSED');
    console.log('✅ Step 7: Conditional escrow disbursed and incident marked CLOSED');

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
    escrowDatabase.push({
      id: disputedEscrowId,
      incidentId: failedIncId,
      funderName: 'Oromia Rural Water Restoration Fund',
      amountSol: 15.0,
      status: 'HELD',
      conditions: {
        repairClaimSubmitted: true,
        independentlyVerified: false,
        noOpenDisputes: false,
      },
      createdAt: new Date().toISOString(),
    });

    const blockedEscrowRes = await testRequest(
      server,
      `/api/v1/funding/escrow/${disputedEscrowId}/release`,
      'POST'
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
    console.log('✅ Step 8C: Citizen direct community dispute feedback logged successfully');

    console.log('\n======================================================');
    console.log('🎉 ALL 13 RESTORATION & SECURITY SUITE TESTS PASSED');
    console.log('======================================================\n');
  } finally {
    server.close();
  }
}

runVerificationSuite().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
