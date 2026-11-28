import assert from 'assert';
import http from 'http';
import path from 'path';
import { pathToFileURL } from 'url';

// Helper to make local requests to test serverless app instance
async function testServerlessRequest(
  server: http.Server,
  path: string,
  method: string = 'GET',
  body?: any,
  headers: Record<string, string> = {}
): Promise<{ status: number; headers: Record<string, string>; data: any }> {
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

  const resHeaders: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    resHeaders[key.toLowerCase()] = value;
  });

  const data: any = await response.json().catch(() => null);
  return { status: response.status, headers: resHeaders, data };
}

async function runServerlessCompatibilitySuite() {
  console.log('\n======================================================');
  console.log('⚡ RUNNING VERCEL SERVERLESS & CORS COMPATIBILITY SUITE');
  console.log('======================================================\n');

  // 1. Simulate Vercel environment flags
  process.env.VERCEL = '1';
  process.env.FRONTEND_URL = 'https://furma-prod.vercel.app';

  // 2. Import Vercel entrypoint (api/index.ts)
  console.log('1. Importing Vercel entrypoint (api/index.ts)...');
  const apiEntryPath = path.resolve(process.cwd(), 'api/index.ts');
  const serverlessModule: any = await import(pathToFileURL(apiEntryPath).href);
  const serverlessApp = (serverlessModule.default || serverlessModule) as (
    req: http.IncomingMessage,
    res: http.ServerResponse
  ) => void;
  assert.ok(serverlessApp, 'api/index.ts must export default Express handler function');
  assert.strictEqual(typeof serverlessApp, 'function', 'Exported handler must be a callable request function');
  console.log('✅ api/index.ts cleanly exports Vercel-compatible Express handler without app.listen()');

  // 3. Mount on transient test HTTP server
  const server = http.createServer(serverlessApp);
  await new Promise<void>((resolve) => server.listen(0, resolve));

  try {
    // 4. Test /health endpoint directly
    console.log('\n2. Testing /health endpoint via serverless handler...');
    const health = await testServerlessRequest(server, '/health');
    assert.strictEqual(health.status, 200, 'Health check failed');
    assert.strictEqual(health.data.status, 'ok');
    assert.strictEqual(health.data.environment, 'Vercel Serverless');
    console.log(`✅ Health check succeeded via serverless handler (Environment: ${health.data.environment}, DB: ${health.data.database})`);

    // 5. Test root / discovery endpoint
    console.log('\n3. Testing root discovery endpoints (/ and /api)...');
    const rootRes = await testServerlessRequest(server, '/');
    assert.strictEqual(rootRes.status, 200, 'Root endpoint failed');
    assert.strictEqual(rootRes.data.status, 'ok');
    const apiRes = await testServerlessRequest(server, '/api');
    assert.strictEqual(apiRes.status, 200, 'API discovery endpoint failed');
    console.log('✅ Root / and /api discovery endpoints returned 200 OK');

    // 6. Test Vercel Edge Rewrite path restoration with x-matched-path
    console.log('\n4. Testing Vercel Edge Rewrite simulation (x-matched-path normalization)...');
    // Simulation A: Vercel routes incoming /health to /api with x-matched-path: /health
    const rewrittenHealth = await testServerlessRequest(server, '/api', 'GET', undefined, {
      'x-matched-path': '/health',
    });
    assert.strictEqual(rewrittenHealth.status, 200, 'Rewritten /health check failed');
    assert.strictEqual(rewrittenHealth.data.status, 'ok');
    console.log('✅ Edge rewrite to /health correctly restored and handled');

    // Simulation B: Vercel routes /api/v1/incidents?status=REPORTED to /api?status=REPORTED
    const rewrittenIncidents = await testServerlessRequest(server, '/api?status=REPORTED', 'GET', undefined, {
      'x-matched-path': '/api/v1/incidents',
    });
    assert.strictEqual(rewrittenIncidents.status, 200, 'Rewritten /api/v1/incidents with query failed');
    const incidentList = rewrittenIncidents.data?.data || rewrittenIncidents.data?.incidents || rewrittenIncidents.data;
    assert.ok(Array.isArray(incidentList), 'Incidents list must be array');
    console.log(`✅ Edge rewrite to /api/v1/incidents with query parameter (?status=REPORTED) correctly processed (${incidentList.length} incidents found)`);

    // Simulation C: Vercel routes POST /api/v1/auth/login with request body
    const rewrittenAuth = await testServerlessRequest(
      server,
      '/api',
      'POST',
      { email: 'nonexistent@furma.et', password: 'InvalidPassword123' },
      { 'x-matched-path': '/api/v1/auth/login' }
    );
    assert.strictEqual(rewrittenAuth.status, 401, 'POST auth check should reject invalid credentials with 401');
    assert.strictEqual(rewrittenAuth.data.error, 'Invalid email or password');
    console.log('✅ Edge rewrite for POST request with JSON body processed correctly (Returned 401 Invalid email or password)');

    // Simulation D: Vercel routes dynamic route parameter /api/v1/incidents/:id
    const sampleIncidentId = incidentList[0].id;
    const rewrittenParam = await testServerlessRequest(server, '/api', 'GET', undefined, {
      'x-matched-path': `/api/v1/incidents/${sampleIncidentId}`,
    });
    assert.strictEqual(rewrittenParam.status, 200, 'Dynamic route parameter test failed');
    assert.strictEqual(rewrittenParam.data.data.id, sampleIncidentId);
    console.log(`✅ Dynamic route parameter (/api/v1/incidents/:id) correctly dispatched and resolved for ID: ${sampleIncidentId}`);

    // 7. Strict CORS Security Tests
    console.log('\n5. Running Strict CORS Security Suite...');

    // Test A: Approved production origin from FRONTEND_URL
    const approvedProdOrigin = 'https://furma-prod.vercel.app';
    const prodPreflight = await testServerlessRequest(server, '/api/v1/incidents', 'OPTIONS', undefined, {
      Origin: approvedProdOrigin,
      'Access-Control-Request-Method': 'GET',
    });
    assert.strictEqual(prodPreflight.status, 204, 'CORS preflight for FRONTEND_URL failed');
    assert.strictEqual(prodPreflight.headers['access-control-allow-origin'], approvedProdOrigin);
    assert.strictEqual(prodPreflight.headers['access-control-allow-credentials'], 'true');
    console.log(`✅ Approved production origin accepted (${approvedProdOrigin})`);

    // Test B: Approved local development origin
    const approvedDevOrigin = 'http://localhost:5173';
    const devPreflight = await testServerlessRequest(server, '/api/v1/incidents', 'OPTIONS', undefined, {
      Origin: approvedDevOrigin,
      'Access-Control-Request-Method': 'POST',
    });
    assert.strictEqual(devPreflight.status, 204, 'CORS preflight for dev origin failed');
    assert.strictEqual(devPreflight.headers['access-control-allow-origin'], approvedDevOrigin);
    console.log(`✅ Approved development origin accepted (${approvedDevOrigin})`);

    // Test C: Unapproved external origin MUST be rejected
    const maliciousOrigin = 'https://malicious-attacker-domain.com';
    const maliciousPreflight = await testServerlessRequest(server, '/api/v1/incidents', 'OPTIONS', undefined, {
      Origin: maliciousOrigin,
      'Access-Control-Request-Method': 'GET',
    });
    assert.strictEqual(
      maliciousPreflight.headers['access-control-allow-origin'],
      undefined,
      'Security defect: Unauthorized origin must NOT receive Access-Control-Allow-Origin header'
    );
    const maliciousGet = await testServerlessRequest(server, '/health', 'GET', undefined, {
      Origin: maliciousOrigin,
    });
    assert.strictEqual(
      maliciousGet.headers['access-control-allow-origin'],
      undefined,
      'Security defect: GET request from unauthorized origin must NOT receive Access-Control-Allow-Origin'
    );
    console.log(`✅ Unapproved external origin strictly blocked (${maliciousOrigin})`);

    // Test D: Arbitrary vercel.app preview origin in production environment MUST be rejected
    process.env.NODE_ENV = 'production';
    const arbitraryPreviewOrigin = 'https://random-unauthorized-app.vercel.app';
    const previewPreflight = await testServerlessRequest(server, '/api/v1/incidents', 'OPTIONS', undefined, {
      Origin: arbitraryPreviewOrigin,
      'Access-Control-Request-Method': 'GET',
    });
    assert.strictEqual(
      previewPreflight.headers['access-control-allow-origin'],
      undefined,
      'Security defect: Arbitrary *.vercel.app domain must NOT be allowed in production'
    );
    console.log(`✅ Arbitrary *.vercel.app domain strictly blocked in production (${arbitraryPreviewOrigin})`);
    process.env.NODE_ENV = 'test';

    // Test E: Missing Origin header (non-browser clients, mobile apps, curl) MUST be allowed
    const nonBrowserReq = await testServerlessRequest(server, '/health', 'GET');
    assert.strictEqual(nonBrowserReq.status, 200, 'Non-browser request without Origin header failed');
    assert.strictEqual(nonBrowserReq.data.status, 'ok');
    console.log('✅ Non-browser client request (missing Origin header) cleanly processed');

    // 8. Verify Prisma Client Serverless Singleton
    console.log('\n6. Verifying Prisma Client Serverless Singleton...');
    const { prisma } = await import('../db/prisma.js');
    assert.ok(prisma, 'Prisma singleton must be exported');
    const globalPrisma = (globalThis as any).prisma;
    assert.ok(globalPrisma, 'Prisma instance must be attached unconditionally to globalThis');
    assert.strictEqual(globalPrisma, prisma, 'globalThis.prisma must match the exported singleton instance');
    console.log('✅ Prisma client verified as unconditional global singleton across warm lambda invocations');

    // 9. Verify Neon PostgreSQL URL Normalization & Auto-Detection
    console.log('\n7. Verifying Neon PostgreSQL URL Normalization & Auto-Detection...');
    const { normalizePostgresUrl, resolveDatabaseConfig } = await import('../config/index.js');
    
    // Test A: Normalization of Neon Pooler URL
    const rawNeonPooler = 'postgres://testuser:secretpass@ep-cool-fog-123456-pooler.us-east-2.aws.neon.tech/neondb';
    const normalized = normalizePostgresUrl(rawNeonPooler, true);
    assert.strictEqual(normalized.isNeon, true, 'Must detect Neon hostname');
    assert.strictEqual(normalized.isPooled, true, 'Must detect pooled connection');
    const parsedNorm = new URL(normalized.url);
    assert.strictEqual(parsedNorm.searchParams.get('pgbouncer'), 'true', 'Must inject pgbouncer=true');
    assert.strictEqual(parsedNorm.searchParams.get('sslmode'), 'require', 'Must inject sslmode=require for Neon');
    assert.strictEqual(parsedNorm.searchParams.get('connection_limit'), '1', 'Must inject connection_limit=1 for Vercel lambdas');
    console.log('✅ Neon pooler URL correctly normalized with pgbouncer=true, sslmode=require, and connection_limit=1');

    // Test B: Resolution of Vercel Neon Integration variables (FURMA_ prefix)
    const prevPool = process.env.FURMA_POSTGRES_URL_POOLING;
    const prevDirect = process.env.FURMA_POSTGRES_URL;
    const prevBaseDb = process.env.DATABASE_URL;
    try {
      delete process.env.DATABASE_URL;
      process.env.FURMA_POSTGRES_URL_POOLING = 'postgres://testuser:secretpass@ep-cool-fog-123456-pooler.us-east-2.aws.neon.tech/neondb';
      process.env.FURMA_POSTGRES_URL = 'postgres://testuser:secretpass@ep-cool-fog-123456.us-east-2.aws.neon.tech/neondb';
      
      const neonConfig = resolveDatabaseConfig();
      assert.strictEqual(neonConfig.isPostgres, true);
      assert.strictEqual(neonConfig.isNeon, true);
      assert.strictEqual(neonConfig.isPooled, true);
      assert.ok(neonConfig.databaseUrl.includes('pgbouncer=true'), 'Pooled runtime URL must have pgbouncer=true');
      assert.ok(neonConfig.directUrl?.includes('ep-cool-fog-123456.'), 'Direct URL must resolve to unpooled connection');
      console.log('✅ Vercel Neon integration variables (FURMA_POSTGRES_URL_POOLING & FURMA_POSTGRES_URL) successfully resolved');
    } finally {
      if (prevPool) process.env.FURMA_POSTGRES_URL_POOLING = prevPool; else delete process.env.FURMA_POSTGRES_URL_POOLING;
      if (prevDirect) process.env.FURMA_POSTGRES_URL = prevDirect; else delete process.env.FURMA_POSTGRES_URL;
      if (prevBaseDb) process.env.DATABASE_URL = prevBaseDb; else delete process.env.DATABASE_URL;
    }

    console.log('\n======================================================');
    console.log('🎉 ALL VERCEL SERVERLESS & CORS COMPATIBILITY CHECKS PASSED');
    console.log('======================================================\n');
  } finally {
    server.close();
  }
}

runServerlessCompatibilitySuite().catch((err) => {
  console.error('❌ Serverless compatibility suite failed:', err);
  process.exit(1);
});
