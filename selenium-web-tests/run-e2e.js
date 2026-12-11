require('dotenv').config();
const path = require('path');
const fs = require('fs');
const { createDriver } = require('./helpers/browser');
const { generateExcelReport } = require('./helpers/excelReporter');
const { startLocalTestServers } = require('./helpers/mockBackend');
const { runWebE2ESuite } = require('./specs/webE2E.spec');

async function main() {
  const args = process.argv.slice(2);
  const headless = args.includes('--headless') || process.env.HEADLESS === 'true';
  const useLocal = args.includes('--local');

  let localServer = null;
  let baseUrl = process.env.BASE_URL || 'http://localhost:5173';

  if (useLocal) {
    const distDir = path.resolve(__dirname, '..', 'frontend', 'dist');
    if (!fs.existsSync(distDir)) {
      throw new Error(`frontend/dist not found at ${distDir}. Run "npm run build" in frontend/ first.`);
    }
    localServer = await startLocalTestServers({ frontendDistDir: distDir });
    baseUrl = localServer.baseUrl;
    console.log(`[Local Mode] Started SmartQueue SPA + Mock API at ${baseUrl}`);
  }

  const config = {
    baseUrl,
    isLocalMock: useLocal,
    customerEmail: process.env.TEST_CUSTOMER_EMAIL || 'customer.e2e@smartqueue.test',
    customerPassword: process.env.TEST_CUSTOMER_PASSWORD || 'Password@123',
    ownerEmail: process.env.TEST_OWNER_EMAIL || 'owner.e2e@smartqueue.test',
    ownerPassword: process.env.TEST_OWNER_PASSWORD || 'Password@123',
    otpCode: process.env.TEST_OTP_CODE || '123456',
  };

  console.log(`\n=== SmartQueue Selenium Web E2E Runner ===`);
  console.log(`Target URL : ${config.baseUrl}`);
  console.log(`Headless   : ${headless}`);
  console.log(`Mode       : ${useLocal ? 'Local SPA + Mock API' : 'Live Environment'}\n`);

  const suiteStart = Date.now();
  let driver;
  let results = [];
  let routeCoverage = [];

  try {
    driver = await createDriver({ headless });
    const out = await runWebE2ESuite(driver, config);
    results = out.results;
    routeCoverage = out.routeCoverage;
  } finally {
    if (driver) {
      await driver.quit();
    }
    if (localServer) {
      await localServer.close();
    }
  }

  const totalDurationMs = Date.now() - suiteStart;
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  const p0Fails = results.filter((r) => r.status === 'FAIL' && r.priority === 'P0').length;

  const reportPath = path.resolve(__dirname, '..', 'reports', 'SmartQueue_Web_E2E_Analysis_Report.xlsx');
  await generateExcelReport({
    results,
    routeCoverage,
    outputPath: reportPath,
    meta: {
      title: 'SmartQueue Web Application — Selenium E2E & Excel Analysis Report',
      mode: useLocal ? 'Local SPA (frontend/dist) + Mock API' : 'Live Full-Stack',
      baseUrl: config.baseUrl,
      platform: headless ? 'Google Chrome (Headless) + Selenium WebDriver' : 'Google Chrome + Selenium WebDriver',
      executedAt: new Date().toISOString(),
      totalDurationMs,
      deployGate: p0Fails === 0 && failed === 0 ? 'E2E PASSED' : `BLOCKED (${failed} failures, ${p0Fails} P0)`,
    },
  });

  console.log(`\n=== Execution Summary ===`);
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed} | Duration: ${(totalDurationMs / 1000).toFixed(2)}s`);
  console.log(`Excel Analysis Report: ${reportPath}\n`);

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Fatal runner error:', err);
  process.exit(1);
});
