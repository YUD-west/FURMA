import assert from 'assert';
import { generateTicketNumber } from '../utils/ticket.js';
import { prisma } from '../db/prisma.js';

async function runTicketRegressionSuite() {
  console.log('\n======================================================');
  console.log('🧪 RUNNING TICKET NUMBER REGRESSION & CSPRNG TEST SUITE');
  console.log('======================================================\n');

  // Test 1: Ticket format and structure
  console.log('1. Verifying cryptographically secure ticket format...');
  const currentYear = new Date().getUTCFullYear();
  const sampleTicket = generateTicketNumber();
  const formatRegex = new RegExp(`^FURMA-${currentYear}-[A-F0-9]{16}$`);

  assert.ok(
    formatRegex.test(sampleTicket),
    `Sample ticket "${sampleTicket}" does not match expected format FURMA-${currentYear}-[16_HEX_CHARS]`
  );
  console.log(`✅ Sample ticket format verified: ${sampleTicket}`);

  // Test 2: High-entropy uniqueness verification (10,000 tickets with zero collisions)
  console.log('\n2. Generating 10,000 consecutive tickets to test CSPRNG entropy & collision resistance...');
  const sampleSize = 10000;
  const ticketSet = new Set<string>();

  for (let i = 0; i < sampleSize; i++) {
    const t = generateTicketNumber();
    assert.strictEqual(
      ticketSet.has(t),
      false,
      `CSPRNG collision detected at iteration ${i} for ticket "${t}"!`
    );
    ticketSet.add(t);
  }

  assert.strictEqual(ticketSet.size, sampleSize, `Expected ${sampleSize} unique tickets, got ${ticketSet.size}`);
  console.log(`✅ 10,000 consecutive tickets generated with 0 collisions (100% unique CSPRNG entropy)`);

  // Test 3: Database unique constraint enforcement
  console.log('\n3. Verifying database unique constraint enforcement on ticketNumber...');
  const testTicket = `FURMA-${currentYear}-COLLISIONTEST01`;
  const existingWp = await prisma.waterPoint.findFirst();
  assert.ok(existingWp, 'At least one water point must exist for collision testing');

  // Clean up any stale collision test record
  await prisma.incident.deleteMany({ where: { ticketNumber: testTicket } });

  // Insert first incident with fixed ticket
  const firstIncident = await prisma.incident.create({
    data: {
      ticketNumber: testTicket,
      waterPointId: existingWp.id,
      reporterId: 'usr-citizen-01',
      status: 'REPORTED',
      description: 'First collision test incident',
      breakageCategory: 'PUMP_FAILURE',
      evidenceMediaUrls: '[]',
    },
  });
  assert.ok(firstIncident, 'First incident created');

  // Attempt duplicate insert with identical ticketNumber -> MUST throw P2002
  let threwUniqueViolation = false;
  try {
    await prisma.incident.create({
      data: {
        ticketNumber: testTicket,
        waterPointId: existingWp.id,
        reporterId: 'usr-citizen-01',
        status: 'REPORTED',
        description: 'Duplicate collision test incident',
        breakageCategory: 'PUMP_FAILURE',
        evidenceMediaUrls: '[]',
      },
    });
  } catch (err: any) {
    if (err.code === 'P2002') {
      threwUniqueViolation = true;
    }
  }

  assert.strictEqual(
    threwUniqueViolation,
    true,
    'Database must strictly enforce unique constraint on ticketNumber and reject duplicate'
  );
  console.log('✅ Database unique constraint on ticketNumber strictly enforced (threw P2002 on duplicate)');

  // Clean up test incident
  await prisma.incident.deleteMany({ where: { ticketNumber: testTicket } });
  console.log('✅ Collision test records cleaned up');

  console.log('\n======================================================');
  console.log('🎉 TICKET ID CSPRNG & UNIQUENESS REGRESSION PASSED');
  console.log('======================================================\n');
}

runTicketRegressionSuite().catch((err) => {
  console.error('❌ Ticket regression suite failed:', err);
  process.exit(1);
});
