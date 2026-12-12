const fs = require('fs');
const path = require('path');
const ExcelJS = require(path.resolve(__dirname, '..', 'selenium-web-tests', 'node_modules', 'exceljs'));

const REPORTS_DIR = __dirname;
const MASTER_XLSX = path.join(REPORTS_DIR, 'SmartQueue_Master_QA_Report.xlsx');
const LOAD_JSON = path.join(REPORTS_DIR, 'load-test-summary.json');

function fmtNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function fmtMs(n) {
  return `${Number(n || 0).toFixed(1)}ms`;
}

async function readMasterCases(xlsxPath) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsxPath);
  const ws = wb.getWorksheet('All Test Cases (Master)');
  if (!ws) {
    throw new Error('Sheet "All Test Cases (Master)" not found in SmartQueue_Master_QA_Report.xlsx');
  }
  const headers = [];
  ws.getRow(1).eachCell((cell, col) => {
    headers[col] = String(cell.value || '').trim();
  });
  const rows = [];
  ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const obj = {};
    row.eachCell((cell, col) => {
      obj[headers[col]] = cell.value;
    });
    if (obj['Test ID']) rows.push(obj);
  });
  return rows;
}

function summarizeGroup(cases, keyField, order) {
  const map = new Map();
  for (const name of order) {
    map.set(name, { name, total: 0, passed: 0, failed: 0 });
  }
  for (const c of cases) {
    const key = String(c[keyField] || 'Other');
    if (!map.has(key)) {
      map.set(key, { name: key, total: 0, passed: 0, failed: 0 });
    }
    const entry = map.get(key);
    entry.total += 1;
    if (String(c['Status']).toUpperCase() === 'PASS') {
      entry.passed += 1;
    } else {
      entry.failed += 1;
    }
  }
  return [...map.values()].filter((g) => g.total > 0);
}

function renderDetailsBlock(title, cases) {
  const passed = cases.filter((c) => String(c['Status']).toUpperCase() === 'PASS').length;
  const lines = [
    `<details>`,
    `<summary><b>${title} (${passed}/${cases.length} Passed)</b></summary>`,
    ``,
    `| Test ID | Category | Module / Screen | Test Case | Status | Duration |`,
    `| :--- | :--- | :--- | :--- | :---: | :---: |`,
  ];
  for (const c of cases) {
    const statusIcon = String(c['Status']).toUpperCase() === 'PASS' ? '✅ PASS' : '❌ FAIL';
    const name = String(c['Test Case Name'] || '').replace(/\|/g, '\\|');
    const mod = String(c['Module / Screen'] || '').replace(/\|/g, '\\|');
    lines.push(`| \`${c['Test ID']}\` | ${c['Category']} | ${mod} | ${name} | ${statusIcon} | ${c['Duration (ms)'] ?? 0}ms |`);
  }
  lines.push(``, `</details>`, ``);
  return lines.join('\n');
}

async function main() {
  const allCases = await readMasterCases(MASTER_XLSX);
  const loadData = JSON.parse(fs.readFileSync(LOAD_JSON, 'utf8'));

  const total = allCases.length;
  const totalPassed = allCases.filter((c) => String(c['Status']).toUpperCase() === 'PASS').length;
  const totalFailed = total - totalPassed;
  const passPct = total === 0 ? '0.0' : ((totalPassed / total) * 100).toFixed(0);

  const categories = summarizeGroup(allCases, 'Category', [
    'Unit Testing',
    'Validation & Security',
    'Functional Testing',
    'UI/UX Testing',
    'Load & Performance',
  ]);

  const suites = summarizeGroup(allCases, 'Suite / Platform', [
    'Backend (JUnit 5 + MockMvc)',
    'Frontend Unit (Node Test)',
    'Web E2E (Selenium Chrome)',
    'Mobile E2E & Appium (Node.js)',
    'Load Test (300 VUs / 60s)',
  ]);

  const webCases = allCases.filter((c) => c['Suite / Platform'] === 'Web E2E (Selenium Chrome)');
  const mobCases = allCases.filter((c) => c['Suite / Platform'] === 'Mobile E2E & Appium (Node.js)');
  const feCases = allCases.filter((c) => c['Suite / Platform'] === 'Frontend Unit (Node Test)');
  const beCases = allCases.filter((c) => c['Suite / Platform'] === 'Backend (JUnit 5 + MockMvc)');
  const ldCases = allCases.filter((c) => c['Suite / Platform'] === 'Load Test (300 VUs / 60s)');

  const countPass = (arr) => arr.filter((c) => String(c['Status']).toUpperCase() === 'PASS').length;

  const ls = loadData.summary;
  const lm = loadData.meta;
  const successRatePct = ((1 - Number(ls.errorRate || 0)) * 100).toFixed(2);
  const errorRatePct = (Number(ls.errorRate || 0) * 100).toFixed(2);

  const md = [];
  md.push(`## SmartQueue — Automated QA & 4 Separate Deliverable Reports`);
  md.push(``);
  md.push(`### 4 Separate Reports Generated (Downloadable Individually Below in Artifacts)`);
  md.push(``);
  md.push(`| # | Report Name | Artifact / File | Total | Passed | Failed | Pass Rate |`);
  md.push(`| :---: | :--- | :--- | :---: | :---: | :---: | :---: |`);
  md.push(`| **1** | **Master Consolidated QA Report** | \`1-SmartQueue-Master-QA-Report\` (\`SmartQueue_Master_QA_Report.xlsx\`) | ${total} | ${totalPassed} | ${totalFailed} | ${totalFailed === 0 ? `✅ ${passPct}%` : `❌ FAIL`} |`);
  md.push(`| **2** | **Web Selenium E2E Analysis Report** | \`2-SmartQueue-Web-E2E-Report\` (\`SmartQueue_Web_E2E_Analysis_Report.xlsx\`) | ${webCases.length} | ${countPass(webCases)} | ${webCases.length - countPass(webCases)} | ${webCases.length === countPass(webCases) ? '✅ 100%' : '❌ FAIL'} |`);
  md.push(`| **3** | **Mobile Appium & API E2E Report** | \`3-SmartQueue-Mobile-Appium-Report\` (\`SmartQueue_Mobile_Appium_Report.xlsx\`) | ${mobCases.length} | ${countPass(mobCases)} | ${mobCases.length - countPass(mobCases)} | ${mobCases.length === countPass(mobCases) ? '✅ 100%' : '❌ FAIL'} |`);
  md.push(`| **4** | **Baseline Load Test Report (${lm.vus} VUs · ${Math.round(lm.durationSec)}s)** | \`4-SmartQueue-Baseline-Load-Report\` (\`SmartQueue_Baseline_Load_Report.xlsx\`) | ${ldCases.length} | ${countPass(ldCases)} | ${ldCases.length - countPass(ldCases)} | ${ldCases.length === countPass(ldCases) ? '✅ 100%' : '❌ FAIL'} |`);
  md.push(``);

  md.push(`### Category Breakdown`);
  md.push(``);
  md.push(`| Test Category | Total | Passed | Failed | Status |`);
  md.push(`| :--- | :---: | :---: | :---: | :---: |`);
  for (const cat of categories) {
    const label = cat.name === 'Load & Performance' ? `Baseline / Load Testing (${lm.vus} VUs · ${Math.round(lm.durationSec)}s)` : cat.name;
    const status = cat.failed === 0 ? '✅ PASS' : '❌ FAIL';
    md.push(`| ${label} | ${cat.total} | ${cat.passed} | ${cat.failed} | ${status} |`);
  }
  md.push(`| **Total Live Executed** | **${total}** | **${totalPassed}** | **${totalFailed}** | **${totalFailed === 0 ? `✅ ${passPct}% PASS` : `❌ ${totalFailed} FAILED`}** |`);
  md.push(``);

  md.push(`### Suite Breakdown`);
  md.push(``);
  md.push(`| Automated Suite | Total | Passed | Failed | Status |`);
  md.push(`| :--- | :---: | :---: | :---: | :---: |`);
  for (const su of suites) {
    const status = su.failed === 0 ? '✅ PASS' : '❌ FAIL';
    md.push(`| ${su.name} | ${su.total} | ${su.passed} | ${su.failed} | ${status} |`);
  }
  md.push(``);

  md.push(`### Baseline / Load Test Telemetry (${lm.vus} Concurrent VUs · ${Math.round(lm.durationSec)}s)`);
  md.push(``);
  md.push(`| Metric | Result |`);
  md.push(`| :--- | :--- |`);
  md.push(`| Total HTTP Requests | ${fmtNum(ls.totalRequests)} |`);
  md.push(`| Duration | ${Number(lm.durationSec).toFixed(2)}s |`);
  md.push(`| Throughput (RPS) | ${Number(ls.rps).toFixed(2)} req/sec |`);
  md.push(
    `| Response Times (Min / Avg / P50 / P95 / Max) | \`${fmtMs(ls.minMs)}\` / \`${fmtMs(ls.avgMs)}\` / \`${fmtMs(ls.p50Ms)}\` / \`${fmtMs(ls.p95Ms)}\` / \`${fmtMs(ls.maxMs)}\` |`
  );
  md.push(`| Success / Error Rate | ${successRatePct}% (${fmtNum(ls.errorCount)} errors, ${errorRatePct}%) |`);
  md.push(``);

  md.push(renderDetailsBlock('Report 1A — Core Backend JUnit 5 & MockMvc Cases', beCases));
  md.push(renderDetailsBlock('Report 1B — Frontend Unit & Component Contracts', feCases));
  md.push(renderDetailsBlock('Report 2 — Selenium Headless Chrome Web E2E & UI/UX Cases', webCases));
  md.push(renderDetailsBlock('Report 3 — Mobile Appium & API E2E Cases', mobCases));
  md.push(renderDetailsBlock(`Report 4 — Baseline Load & Endpoint SLA Checks (${lm.vus} VUs · ${Math.round(lm.durationSec)}s)`, ldCases));

  md.push(`_Job summary generated at run-time_`);

  const output = md.join('\n');
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    fs.appendFileSync(summaryFile, output + '\n', 'utf8');
    console.log(`GitHub Step Summary written to: ${summaryFile}`);
  } else {
    console.log(output);
  }
}

main().catch((err) => {
  console.error('Failed to write GitHub Step Summary:', err);
  process.exit(1);
});
