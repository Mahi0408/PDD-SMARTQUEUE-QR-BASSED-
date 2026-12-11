require('dotenv').config();
const path = require('path');
const { getAppiumConfig } = require('./config/capabilities');
const { initMobileDriver, captureMobileScreenshot } = require('./helpers/mobileDriver');
const { generateMobileExcelReport } = require('./helpers/excelReporter');
const { getAuthSpecs } = require('./specs/01-auth-onboarding.spec');
const { getCustomerSpecs } = require('./specs/02-customer-e2e.spec');
const { getOwnerSpecs } = require('./specs/03-owner-e2e.spec');
const { getSecondarySpecs } = require('./specs/04-secondary-screens.spec');
const { getMobileApiE2ESpecs } = require('./specs/05-mobile-api-e2e.spec');
const { getMobileScreenContractSpecs } = require('./specs/06-mobile-screen-ui-contracts.spec');

const SCREEN_COVERAGE = [
  { screen: 'RoleSelectionScreen', role: 'Auth', testIds: ['MOB-01', 'MOB-UI-04'] },
  { screen: 'LoginScreen', role: 'Auth', testIds: ['MOB-02', 'MOB-05', 'MOB-11', 'MOB-API-11', 'MOB-API-12', 'MOB-UI-05'] },
  { screen: 'RegisterScreen', role: 'Auth', testIds: ['MOB-03', 'MOB-04', 'MOB-API-07', 'MOB-UI-06'] },
  { screen: 'OtpScreen', role: 'Auth', testIds: ['MOB-04', 'MOB-API-08', 'MOB-UI-07'] },
  { screen: 'CustomerRegisterScreen', role: 'Auth', testIds: ['MOB-16', 'MOB-API-09', 'MOB-UI-08'] },
  { screen: 'OwnerRegisterScreen', role: 'Auth', testIds: ['MOB-17', 'MOB-API-10', 'MOB-UI-09'] },
  { screen: 'CustomerDashboard', role: 'Customer', testIds: ['MOB-06', 'MOB-API-13', 'MOB-UI-10'] },
  { screen: 'ScanQrScreen', role: 'Customer', testIds: ['MOB-07', 'MOB-API-04', 'MOB-API-05', 'MOB-API-06', 'MOB-UI-11'] },
  { screen: 'CustomerJoinQueueScreen', role: 'Customer', testIds: ['MOB-08', 'MOB-API-14', 'MOB-API-15', 'MOB-UI-12'] },
  { screen: 'LiveTokenScreen', role: 'Customer', testIds: ['MOB-08', 'MOB-09', 'MOB-API-16', 'MOB-UI-13'] },
  { screen: 'CustomerHistoryScreen', role: 'Customer', testIds: ['MOB-10', 'MOB-API-17', 'MOB-UI-14'] },
  { screen: 'CustomerProfileScreen', role: 'Customer', testIds: ['MOB-10', 'MOB-API-18', 'MOB-UI-15'] },
  { screen: 'OwnerDashboard', role: 'Owner', testIds: ['MOB-11', 'MOB-14', 'MOB-API-19', 'MOB-UI-16'] },
  { screen: 'QueueManagementScreen', role: 'Owner', testIds: ['MOB-12', 'MOB-API-21', 'MOB-API-25', 'MOB-UI-17'] },
  { screen: 'CreateQueueScreen', role: 'Owner', testIds: ['MOB-12', 'MOB-API-20', 'MOB-UI-18'] },
  { screen: 'EditQueueScreen', role: 'Owner', testIds: ['MOB-18', 'MOB-UI-19'] },
  { screen: 'ActiveQueueScreen', role: 'Owner', testIds: ['MOB-13', 'MOB-API-22', 'MOB-API-23', 'MOB-UI-20'] },
  { screen: 'QueueQRModal', role: 'Owner', testIds: ['MOB-13', 'MOB-API-24', 'MOB-UI-21'] },
  { screen: 'RecoveryQueueScreen', role: 'Owner', testIds: ['MOB-14', 'MOB-API-26', 'MOB-UI-22'] },
  { screen: 'QueueHistoryScreen', role: 'Owner', testIds: ['MOB-15', 'MOB-API-27', 'MOB-UI-23'] },
  { screen: 'QueueAnalyticsScreen', role: 'Owner', testIds: ['MOB-19', 'MOB-API-28', 'MOB-UI-24'] },
  { screen: 'BusinessProfileScreen', role: 'Owner', testIds: ['MOB-20', 'MOB-API-29', 'MOB-UI-25'] },
  { screen: 'ProfileSettingsScreen', role: 'Owner', testIds: ['MOB-21', 'MOB-API-30', 'MOB-UI-26'] },
  { screen: 'NotificationsScreen', role: 'Owner', testIds: ['MOB-22', 'MOB-API-31', 'MOB-UI-27'] },
];

async function runMobileVerificationSuite(opts = {}) {
  const args = process.argv.slice(2);
  const dryRun = opts.dryRun ?? args.includes('--dry-run');
  const verifyMode = opts.verify ?? args.includes('--verify');
  const platformArg = opts.platform ?? args.find((a) => a.startsWith('--platform='))?.split('=')[1];
  const appiumConfig = getAppiumConfig(platformArg);

  const testConfig = {
    customerEmail: process.env.TEST_CUSTOMER_EMAIL || 'customer.e2e@smartqueue.test',
    customerPassword: process.env.TEST_CUSTOMER_PASSWORD || 'Password@123',
    ownerEmail: process.env.TEST_OWNER_EMAIL || 'owner.e2e@smartqueue.test',
    ownerPassword: process.env.TEST_OWNER_PASSWORD || 'Password@123',
  };

  console.log(`\n=== SmartQueue Appium & Mobile E2E Runner ===`);
  console.log(`Platform   : ${appiumConfig.platform}`);
  console.log(`Mode       : ${verifyMode ? 'Mobile API E2E + Appium Screen Contracts (Node.js)' : dryRun ? 'Dry-Run Validation' : 'Live Appium Device Session'}\n`);

  const suiteStart = Date.now();
  const results = [];
  let driver = null;
  let localServer = null;

  try {
    if (verifyMode) {
      const { startLocalTestServers } = require('../selenium-web-tests/helpers/mockBackend');
      const distDir = path.resolve(__dirname, '..', 'frontend', 'dist');
      localServer = await startLocalTestServers({ frontendDistDir: distDir });

      const verifySpecs = [
        ...getMobileApiE2ESpecs(localServer.baseUrl, testConfig),
        ...getMobileScreenContractSpecs(),
      ];

      for (const tc of verifySpecs) {
        const start = Date.now();
        try {
          const actual = await tc.run();
          results.push({
            ...tc,
            actual,
            status: 'PASS',
            durationMs: Date.now() - start,
            error: '',
            screenshot: '',
            timestamp: new Date().toISOString(),
          });
          console.log(`  [PASS] ${tc.id} - ${tc.name} (${Date.now() - start}ms)`);
        } catch (err) {
          const msg = err?.message || String(err);
          results.push({
            ...tc,
            actual: `Failed: ${msg}`,
            status: 'FAIL',
            durationMs: Date.now() - start,
            error: msg,
            screenshot: '',
            timestamp: new Date().toISOString(),
          });
          console.error(`  [FAIL] ${tc.id} - ${tc.name}: ${msg}`);
        }
      }
    } else {
      const specs = [
        ...getAuthSpecs(testConfig),
        ...getCustomerSpecs(testConfig),
        ...getOwnerSpecs(testConfig),
        ...getSecondarySpecs(testConfig),
      ];

      if (!dryRun) {
        driver = await initMobileDriver(appiumConfig);
      }

      for (const tc of specs) {
        const start = Date.now();
        if (dryRun) {
          results.push({
            ...tc,
            actual: 'Dry-run: spec verified; skipped live Appium device interaction.',
            status: 'SKIP',
            durationMs: Date.now() - start,
            error: 'No live Android/iOS device attached in --dry-run mode.',
            screenshot: '',
            timestamp: new Date().toISOString(),
          });
          console.log(`  [SKIP] ${tc.id} - ${tc.name} (dry-run)`);
          continue;
        }

        try {
          const actual = await tc.run(driver);
          results.push({
            ...tc,
            actual,
            status: 'PASS',
            durationMs: Date.now() - start,
            error: '',
            screenshot: '',
            timestamp: new Date().toISOString(),
          });
          console.log(`  [PASS] ${tc.id} - ${tc.name} (${Date.now() - start}ms)`);
        } catch (err) {
          const screenshot = await captureMobileScreenshot(driver, tc.id);
          const msg = err?.message || String(err);
          results.push({
            ...tc,
            actual: `Failed: ${msg}`,
            status: 'FAIL',
            durationMs: Date.now() - start,
            error: msg,
            screenshot,
            timestamp: new Date().toISOString(),
          });
          console.error(`  [FAIL] ${tc.id} - ${tc.name}: ${msg}`);
        }
      }
    }
  } finally {
    if (driver) await driver.deleteSession();
    if (localServer) await localServer.close();
  }

  const totalDurationMs = Date.now() - suiteStart;
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  const skipped = results.filter((r) => r.status === 'SKIP').length;

  const reportPath = path.resolve(__dirname, '..', 'reports', 'SmartQueue_Mobile_Appium_Report.xlsx');
  await generateMobileExcelReport({
    results,
    screenCoverage: SCREEN_COVERAGE,
    outputPath: reportPath,
    meta: {
      platform: `${appiumConfig.platform} (${appiumConfig.capabilities['appium:automationName']})`,
      appiumServer: `http://${appiumConfig.server.hostname}:${appiumConfig.server.port}`,
      mode: verifyMode
        ? 'Mobile E2E API + Appium Screen Contracts (Node.js)'
        : dryRun
        ? 'Dry-Run Validation'
        : 'Live Device / Emulator',
      executedAt: new Date().toISOString(),
      totalDurationMs,
      deployGate: failed > 0 ? `FAILED (${failed} failures)` : skipped > 0 ? 'DRY-RUN COMPLETE' : 'MOBILE E2E PASSED',
    },
  });

  console.log(`\n=== Mobile Execution Summary ===`);
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed} | Skipped: ${skipped}`);
  console.log(`Excel Report: ${reportPath}\n`);

  return { results, screenCoverage: SCREEN_COVERAGE, passed, failed, skipped, totalDurationMs, reportPath };
}

if (require.main === module) {
  runMobileVerificationSuite()
    .then((summary) => process.exit(summary.failed > 0 ? 1 : 0))
    .catch((err) => {
      console.error('Fatal Appium runner error:', err);
      process.exit(1);
    });
}

module.exports = { runMobileVerificationSuite, SCREEN_COVERAGE };
