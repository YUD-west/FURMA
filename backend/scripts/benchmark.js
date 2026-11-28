const http = require('http');
const zlib = require('zlib');

async function makeRequest(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const start = process.hrtime.bigint();
    const req = http.request({
      hostname: 'localhost',
      port: 4000,
      path,
      method: 'GET',
      headers,
    }, (res) => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        const end = process.hrtime.bigint();
        const durationMs = Number(end - start) / 1e6;
        const buffer = Buffer.concat(chunks);
        resolve({
          status: res.statusCode,
          headers: res.headers,
          durationMs,
          byteLength: buffer.length,
          contentEncoding: res.headers['content-encoding'] || 'none',
        });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function run() {
  console.log('\n======================================================');
  console.log('🚀 FURMA FULL-STACK PERFORMANCE & LATENCY BENCHMARK');
  console.log('======================================================\n');

  const endpoints = [
    { name: 'System Health', path: '/health' },
    { name: 'Water Points Query', path: '/api/v1/water-points' },
    { name: 'Incident Records Query', path: '/api/v1/incidents' },
    { name: 'Funding Pools Query', path: '/api/v1/funding/pools' },
  ];

  for (const ep of endpoints) {
    // 1. Raw uncompressed request
    const raw = await makeRequest(ep.path);

    // 2. GZIP compressed request (First hit)
    const gzip1 = await makeRequest(ep.path, { 'Accept-Encoding': 'gzip' });

    // 3. In-Memory Micro-Cache hit
    const gzip2 = await makeRequest(ep.path, { 'Accept-Encoding': 'gzip' });

    const savings = raw.byteLength > 0
      ? (((raw.byteLength - gzip1.byteLength) / raw.byteLength) * 100).toFixed(1)
      : 0;

    console.log(`Endpoint: ${ep.name} [${ep.path}]`);
    console.log(`  Raw Payload:             ${raw.byteLength.toLocaleString()} bytes`);
    console.log(`  Wire Compressed (Gzip):  ${gzip1.byteLength.toLocaleString()} bytes (${savings}% payload reduction)`);
    console.log(`  Database Direct Latency: ${raw.durationMs.toFixed(2)} ms`);
    console.log(`  Micro-Cached Latency:    ${gzip2.durationMs.toFixed(2)} ms\n`);
  }

  // Concurrency Benchmark: 50 concurrent requests
  console.log('⚡ Concurrency Test (50 parallel requests to /api/v1/incidents)...');
  const t0 = process.hrtime.bigint();
  const promises = [];
  for (let i = 0; i < 50; i++) {
    promises.push(makeRequest('/api/v1/incidents', { 'Accept-Encoding': 'gzip' }));
  }
  const results = await Promise.all(promises);
  const t1 = process.hrtime.bigint();
  const totalConcurrencyMs = Number(t1 - t0) / 1e6;
  const avgLatency = results.reduce((acc, r) => acc + r.durationMs, 0) / results.length;

  console.log(`  Total time for 50 requests: ${totalConcurrencyMs.toFixed(2)} ms`);
  console.log(`  Average latency per request: ${avgLatency.toFixed(2)} ms`);
  console.log(`  Throughput:                  ${((50 / totalConcurrencyMs) * 1000).toFixed(0)} req/sec\n`);

  console.log('======================================================\n');
}

run().catch(console.error);
