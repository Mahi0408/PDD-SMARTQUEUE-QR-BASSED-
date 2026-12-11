require('dotenv').config();
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const { generateLoadExcelReport } = require('./helpers/excelLoadReporter');

function parseArgs() {
  const args = process.argv.slice(2);
  const getNum = (prefix, fallback) => {
    const found = args.find((a) => a.startsWith(prefix));
    return found ? Number(found.split('=')[1]) : fallback;
  };
  return {
    local: args.includes('--local'),
    publicOnly: args.includes('--public-only'),
    vus: getNum('--vus=', Number(process.env.VUS || 300)),
    durationSec: getNum('--duration=', Number(process.env.DURATION_SECONDS || 60)),
    thinkMs: getNum('--think-ms=', Number(process.env.THINK_TIME_MS || 100)),
    timeoutMs: Number(process.env.REQUEST_TIMEOUT_MS || 10000),
  };
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

function computeStats(latencies, errors, durationSec) {
  const sorted = [...latencies].sort((a, b) => a - b);
  const count = latencies.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    count,
    errors,
    errorRate: count === 0 ? 0 : errors / count,
    rps: durationSec === 0 ? 0 : count / durationSec,
    avgMs: count === 0 ? 0 : sum / count,
    minMs: count === 0 ? 0 : sorted[0],
    maxMs: count === 0 ? 0 : sorted[sorted.length - 1],
    p50Ms: percentile(sorted, 50),
    p90Ms: percentile(sorted, 90),
    p95Ms: percentile(sorted, 95),
    p99Ms: percentile(sorted, 99),
  };
}

function sendHttpRequest(urlObj, method, headers, bodyStr, agent, timeoutMs) {
  const lib = urlObj.protocol === 'https:' ? https : http;
  return new Promise((resolve) => {
    const start = performance.now();
    const req = lib.request(
      {
        hostname: urlObj.hostname,
        port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
        path: urlObj.pathname + urlObj.search,
        method,
        headers,
        agent,
        timeout: timeoutMs,
      },
      (res) => {
        let bytes = 0;
        res.on('data', (chunk) => {
          bytes += chunk.length;
        });
        res.on('end', () => {
          resolve({
            status: res.statusCode || 0,
            durationMs: performance.now() - start,
            bytes,
            ok: res.statusCode >= 200 && res.statusCode < 400,
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Request timeout'));
    });

    req.on('error', () => {
      resolve({
        status: 0,
        durationMs: performance.now() - start,
        bytes: 0,
        ok: false,
      });
    });

    if (bodyStr) {
      req.write(bodyStr);
    }
    req.end();
  });
}

async function authenticateForLoad(baseUrl, agent, timeoutMs) {
  const tokens = { customerToken: null, ownerToken: null };
  const custEmail = process.env.TEST_CUSTOMER_EMAIL || 'customer.e2e@smartqueue.test';
  const custPass = process.env.TEST_CUSTOMER_PASSWORD || 'Password@123';
  const ownerEmail = process.env.TEST_OWNER_EMAIL || 'owner.e2e@smartqueue.test';
  const ownerPass = process.env.TEST_OWNER_PASSWORD || 'Password@123';

  const login = (endpoint, email, password) =>
    new Promise((resolve) => {
      const u = new URL(endpoint, baseUrl);
      const lib = u.protocol === 'https:' ? https : http;
      const body = JSON.stringify({ email, password });
      const req = lib.request(
        {
          hostname: u.hostname,
          port: u.port,
          path: u.pathname,
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
          agent,
          timeout: timeoutMs,
        },
        (res) => {
          let data = '';
          res.on('data', (c) => (data += c));
          res.on('end', () => {
            try {
              const parsed = JSON.parse(data);
              resolve(parsed.accessToken || null);
            } catch {
              resolve(null);
            }
          });
        }
      );
      req.on('error', () => resolve(null));
      req.write(body);
      req.end();
    });

  tokens.customerToken = await login('/api/v1/auth/customer/login', custEmail, custPass);
  tokens.ownerToken = await login('/api/v1/auth/owner/login', ownerEmail, ownerPass);
  return tokens;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const opts = parseArgs();
  let localServer = null;
  let targetUrl = process.env.TARGET_URL || 'http://localhost:8080';

  if (opts.local) {
    const { startLocalTestServers } = require('../selenium-web-tests/helpers/mockBackend');
    const distDir = path.resolve(__dirname, '..', 'frontend', 'dist');
    localServer = await startLocalTestServers({ frontendDistDir: distDir });
    targetUrl = localServer.baseUrl;
  }

  const parsedBase = new URL(targetUrl);
  const isHttps = parsedBase.protocol === 'https:';
  const agent = isHttps
    ? new https.Agent({ keepAlive: true, maxSockets: opts.vus + 50 })
    : new http.Agent({ keepAlive: true, maxSockets: opts.vus + 50 });

  // Pre-flight check in live mode so we fail fast instead of spinning 100 VUs against a closed port
  if (!opts.local) {
    const probeUrl = new URL('/api/v1/dashboard/customer/nearby-businesses', targetUrl);
    const probe = await sendHttpRequest(probeUrl, 'GET', {}, null, agent, 3000);
    if (probe.status === 0) {
      agent.destroy();
      console.error(`\n[ERROR] Cannot reach SmartQueue backend at ${targetUrl}.`);
      console.error(`        Start the Spring Boot server on port 8080 first, or run "npm run test:local" for mock mode.\n`);
      process.exit(1);
    }
  }

  const customerId = process.env.TEST_CUSTOMER_ID || 'cust-1';
  const queueId = process.env.TEST_QUEUE_ID || 'queue-e2e-1';
  const publicQrId = process.env.TEST_PUBLIC_QR_ID || 'pub-e2e-queue-1';
  const custEmail = process.env.TEST_CUSTOMER_EMAIL || 'customer.e2e@smartqueue.test';
  const custPass = process.env.TEST_CUSTOMER_PASSWORD || 'Password@123';

  const authTokens = opts.publicOnly ? { customerToken: null, ownerToken: null } : await authenticateForLoad(targetUrl, agent, opts.timeoutMs);

  // Check if configured public QR exists on target (avoid 404 skew when using default placeholder ID)
  let publicQrValid = opts.local;
  if (!opts.local) {
    const qrProbe = await sendHttpRequest(new URL(`/api/v1/public/qr/${publicQrId}`, targetUrl), 'GET', {}, null, agent, 3000);
    publicQrValid = qrProbe.ok;
  }

  let scenarios;
  if (opts.local || (authTokens.customerToken && authTokens.ownerToken)) {
    scenarios = [
      { key: 'GET /api/v1/dashboard/customer/nearby-businesses', method: 'GET', path: '/api/v1/dashboard/customer/nearby-businesses', weight: 40 },
      ...(publicQrValid ? [{ key: `GET /api/v1/public/qr/${publicQrId}`, method: 'GET', path: `/api/v1/public/qr/${publicQrId}`, weight: 20 }] : [{ key: 'GET /v3/api-docs', method: 'GET', path: '/v3/api-docs', weight: 20 }]),
      {
        key: 'GET /api/v1/dashboard/customer/{id}/tokens',
        method: 'GET',
        path: `/api/v1/dashboard/customer/${customerId}/tokens`,
        headers: authTokens.customerToken ? { Authorization: `Bearer ${authTokens.customerToken}` } : {},
        weight: 15,
      },
      {
        key: 'GET /api/v1/owner/queues/{id}/active',
        method: 'GET',
        path: `/api/v1/owner/queues/${queueId}/active`,
        headers: authTokens.ownerToken ? { Authorization: `Bearer ${authTokens.ownerToken}` } : {},
        weight: 15,
      },
      {
        key: 'POST /api/v1/auth/customer/login',
        method: 'POST',
        path: '/api/v1/auth/customer/login',
        body: JSON.stringify({ email: custEmail, password: custPass }),
        headers: { 'Content-Type': 'application/json' },
        weight: 10,
      },
    ];
  } else {
    console.log('[INFO] Using live public SmartQueue endpoints (MongoDB nearby-businesses + OpenAPI) because .env test credentials are not seeded on target.');
    scenarios = [
      { key: 'GET /api/v1/dashboard/customer/nearby-businesses', method: 'GET', path: '/api/v1/dashboard/customer/nearby-businesses', weight: 80 },
      ...(publicQrValid
        ? [{ key: `GET /api/v1/public/qr/${publicQrId}`, method: 'GET', path: `/api/v1/public/qr/${publicQrId}`, weight: 20 }]
        : [{ key: 'GET /v3/api-docs', method: 'GET', path: '/v3/api-docs', weight: 20 }]),
    ];
  }

  const cumulativeWeights = [];
  let sumWeight = 0;
  for (const s of scenarios) {
    sumWeight += s.weight;
    cumulativeWeights.push(sumWeight);
  }
  const pickScenario = () => {
    const r = Math.random() * sumWeight;
    const idx = cumulativeWeights.findIndex((w) => r <= w);
    return scenarios[idx >= 0 ? idx : 0];
  };

  console.log(`\n=== SmartQueue Baseline Load Test ===`);
  console.log(`Target URL     : ${targetUrl}`);
  console.log(`Mode           : ${opts.local ? 'Local Mock API' : 'Live Target'}`);
  console.log(`Virtual Users  : ${opts.vus} concurrent VUs`);
  console.log(`Duration       : ${opts.durationSec}s (1 minute baseline target)`);
  console.log(`Think Time     : ${opts.thinkMs}ms per VU iteration\n`);

  const endpointRecords = new Map();
  scenarios.forEach((s) => endpointRecords.set(s.key, { weightPct: s.weight, latencies: [], errors: 0 }));

  const allLatencies = [];
  let totalErrors = 0;
  let totalBytes = 0;
  const timelineBuckets = Array.from({ length: opts.durationSec }, (_, i) => ({
    second: i + 1,
    latencies: [],
    errors: 0,
  }));

  const startWall = performance.now();
  const endWall = startWall + opts.durationSec * 1000;

  const progressTimer = setInterval(() => {
    const elapsedSec = Math.min(opts.durationSec, Math.round((performance.now() - startWall) / 1000));
    const currentRps = elapsedSec > 0 ? (allLatencies.length / elapsedSec).toFixed(1) : '0.0';
    console.log(`  [t=${String(elapsedSec).padStart(2, '0')}s/${opts.durationSec}s] Requests: ${allLatencies.length} | Live RPS: ${currentRps} req/sec | Errors: ${totalErrors}`);
  }, 10000);

  const runVirtualUser = async () => {
    while (performance.now() < endWall) {
      const sc = pickScenario();
      const urlObj = new URL(sc.path, targetUrl);
      const headers = { ...(sc.headers || {}) };
      if (sc.body) {
        headers['Content-Length'] = Buffer.byteLength(sc.body);
      }

      const res = await sendHttpRequest(urlObj, sc.method, headers, sc.body, agent, opts.timeoutMs);
      const bucketIdx = Math.min(opts.durationSec - 1, Math.max(0, Math.floor((performance.now() - startWall) / 1000)));

      allLatencies.push(res.durationMs);
      totalBytes += res.bytes;
      const epRec = endpointRecords.get(sc.key);
      epRec.latencies.push(res.durationMs);
      timelineBuckets[bucketIdx].latencies.push(res.durationMs);

      if (!res.ok) {
        totalErrors++;
        epRec.errors++;
        timelineBuckets[bucketIdx].errors++;
      }

      if (opts.thinkMs > 0 && performance.now() < endWall) {
        await sleep(opts.thinkMs);
      }
    }
  };

  await Promise.all(Array.from({ length: opts.vus }, () => runVirtualUser()));
  clearInterval(progressTimer);

  const actualDurationSec = (performance.now() - startWall) / 1000;
  agent.destroy();
  if (localServer) {
    await localServer.close();
  }

  const overall = computeStats(allLatencies, totalErrors, actualDurationSec);
  const slaAvgMs = Number(process.env.SLA_AVG_MS || 300);
  const slaP95Ms = Number(process.env.SLA_P95_MS || 800);
  const slaMaxErrorRate = Number(process.env.SLA_MAX_ERROR_RATE || 0.01);

  const slaVerdict =
    overall.avgMs <= slaAvgMs && overall.p95Ms <= slaP95Ms && overall.errorRate <= slaMaxErrorRate ? 'PASS' : 'FAIL';

  const endpointsSummary = [...endpointRecords.entries()].map(([endpoint, rec]) => ({
    endpoint,
    weightPct: rec.weightPct,
    ...computeStats(rec.latencies, rec.errors, actualDurationSec),
  }));

  const timelineSummary = timelineBuckets.map((b) => {
    const s = computeStats(b.latencies, b.errors, 1);
    return {
      second: b.second,
      count: s.count,
      errors: s.errors,
      avgMs: s.avgMs,
      minMs: s.minMs,
      maxMs: s.maxMs,
    };
  });

  const reportPath = path.resolve(__dirname, '..', 'reports', 'SmartQueue_Baseline_Load_Report.xlsx');
  await generateLoadExcelReport({
    summary: {
      totalRequests: overall.count,
      successCount: overall.count - overall.errors,
      errorCount: overall.errors,
      errorRate: overall.errorRate,
      rps: overall.rps,
      avgMs: overall.avgMs,
      minMs: overall.minMs,
      maxMs: overall.maxMs,
      p50Ms: overall.p50Ms,
      p90Ms: overall.p90Ms,
      p95Ms: overall.p95Ms,
      p99Ms: overall.p99Ms,
      totalBytes,
      slaVerdict,
    },
    endpoints: endpointsSummary,
    timeline: timelineSummary,
    meta: {
      targetUrl,
      mode: opts.local ? 'Local Mock API' : 'Live SmartQueue API',
      vus: opts.vus,
      durationSec: Number(actualDurationSec.toFixed(1)),
      executedAt: new Date().toISOString(),
      slaAvgMs,
      slaP95Ms,
      slaMaxErrorRate,
    },
    outputPath: reportPath,
  });

  const jsonPath = path.resolve(__dirname, '..', 'reports', 'load-test-summary.json');
  fs.writeFileSync(
    jsonPath,
    JSON.stringify(
      {
        summary: {
          totalRequests: overall.count,
          successCount: overall.count - overall.errors,
          errorCount: overall.errors,
          errorRate: overall.errorRate,
          rps: overall.rps,
          avgMs: overall.avgMs,
          minMs: overall.minMs,
          maxMs: overall.maxMs,
          p50Ms: overall.p50Ms,
          p90Ms: overall.p90Ms,
          p95Ms: overall.p95Ms,
          p99Ms: overall.p99Ms,
          totalBytes,
          slaVerdict,
        },
        endpoints: endpointsSummary,
        timeline: timelineSummary,
        meta: {
          targetUrl,
          mode: opts.local ? 'Local Mock API' : 'Live SmartQueue API',
          vus: opts.vus,
          durationSec: Number(actualDurationSec.toFixed(1)),
          executedAt: new Date().toISOString(),
          slaAvgMs,
          slaP95Ms,
          slaMaxErrorRate,
        },
      },
      null,
      2
    )
  );

  console.log(`\n=== Baseline Load Test Results ===`);
  console.log(`Total Requests       : ${overall.count}`);
  console.log(`Requests/sec (RPS)   : ${overall.rps.toFixed(2)} req/sec`);
  console.log(`Response Time (Avg)  : ${overall.avgMs.toFixed(2)} ms`);
  console.log(`Response Time (Min)  : ${overall.minMs.toFixed(2)} ms`);
  console.log(`Response Time (Max)  : ${overall.maxMs.toFixed(2)} ms`);
  console.log(`Response Time (P95)  : ${overall.p95Ms.toFixed(2)} ms`);
  console.log(`Response Time (P99)  : ${overall.p99Ms.toFixed(2)} ms`);
  console.log(`Error Rate           : ${(overall.errorRate * 100).toFixed(2)}% (${overall.errors} errors)`);
  console.log(`SLA Gate             : ${slaVerdict}`);
  console.log(`Excel Report         : ${reportPath}\n`);

  process.exit(slaVerdict === 'PASS' ? 0 : 1);
}

main().catch((err) => {
  console.error('Fatal load test error:', err);
  process.exit(1);
});
