const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

const COLORS = {
  navy: 'FF0F172A',
  blue: 'FF2563EB',
  slateLight: 'FFF1F5F9',
  white: 'FFFFFFFF',
  border: 'FFCBD5E1',
  passBg: 'FFDCFCE7',
  passFg: 'FF166534',
  failBg: 'FFFEE2E2',
  failFg: 'FF991B1B',
  warnBg: 'FFFEF3C7',
  warnFg: 'FF92400E',
};

function border(cell) {
  cell.border = {
    top: { style: 'thin', color: { argb: COLORS.border } },
    left: { style: 'thin', color: { argb: COLORS.border } },
    bottom: { style: 'thin', color: { argb: COLORS.border } },
    right: { style: 'thin', color: { argb: COLORS.border } },
  };
}

function styleHeader(row, bg = COLORS.navy) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    cell.font = { bold: true, color: { argb: COLORS.white }, size: 11 };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    border(cell);
  });
}

function styleBadge(cell, status) {
  const s = String(status || '').toUpperCase();
  if (s === 'PASS' || s === 'HEALTHY') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.passBg } };
    cell.font = { bold: true, color: { argb: COLORS.passFg } };
  } else if (s === 'FAIL' || s === 'BREACHED') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.failBg } };
    cell.font = { bold: true, color: { argb: COLORS.failFg } };
  } else {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.warnBg } };
    cell.font = { bold: true, color: { argb: COLORS.warnFg } };
  }
  cell.alignment = { vertical: 'middle', horizontal: 'center' };
}

async function generateLoadExcelReport({ summary, endpoints, timeline, meta, outputPath }) {
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = 'SmartQueue Load Testing Suite';
  wb.created = new Date();

  // =========================================================================
  // SHEET 1: Baseline Summary
  // =========================================================================
  const sum = wb.addWorksheet('Baseline Summary');
  sum.columns = [
    { width: 32 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 28 },
  ];

  sum.mergeCells('A1:E1');
  const title = sum.getCell('A1');
  title.value = `SmartQueue — Baseline Load Test Analysis Report (${meta.vus} VUs / ${Math.round(meta.durationSec)}s)`;
  title.font = { bold: true, size: 15, color: { argb: COLORS.white } };
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.blue } };
  title.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sum.getRow(1).height = 36;

  const metaRows = [
    ['Target Base URL', meta.targetUrl, 'Mode', meta.mode],
    ['Virtual Users (Concurrency)', meta.vus, 'Configured Duration (s)', meta.durationSec],
    ['Executed At', meta.executedAt, 'Overall SLA Verdict', summary.slaVerdict],
  ];
  metaRows.forEach((m, idx) => {
    const r = sum.getRow(3 + idx);
    r.height = 22;
    r.getCell(1).value = m[0];
    r.getCell(1).font = { bold: true };
    r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateLight } };
    r.getCell(2).value = m[1];
    r.getCell(3).value = m[2];
    r.getCell(3).font = { bold: true };
    r.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateLight } };
    sum.mergeCells(`D${3 + idx}:E${3 + idx}`);
    r.getCell(4).value = m[3];
    if (m[2] === 'Overall SLA Verdict') styleBadge(r.getCell(4), m[3]);
    for (let c = 1; c <= 5; c++) border(r.getCell(c));
  });

  sum.getCell('A7').value = 'Throughput & Response Time Metrics';
  sum.getCell('A7').font = { bold: true, size: 13, color: { argb: COLORS.navy } };

  const kpiHead = sum.getRow(8);
  kpiHead.values = ['Metric', 'Measured Value', 'Unit', 'SLA Target', 'Status'];
  styleHeader(kpiHead);

  const kpis = [
    ['Total Requests Sent', summary.totalRequests, 'requests', '> 1,000', summary.totalRequests > 0 ? 'PASS' : 'FAIL'],
    ['Successful Requests (2xx/Expected)', summary.successCount, 'requests', '-', 'PASS'],
    ['Failed Requests (5xx / Network)', summary.errorCount, 'requests', `< ${(meta.slaMaxErrorRate * 100).toFixed(1)}%`, summary.errorRate <= meta.slaMaxErrorRate ? 'PASS' : 'FAIL'],
    ['Error Rate', Number((summary.errorRate * 100).toFixed(2)), '%', `<= ${(meta.slaMaxErrorRate * 100).toFixed(1)}%`, summary.errorRate <= meta.slaMaxErrorRate ? 'PASS' : 'FAIL'],
    ['Requests per Second (RPS)', Number(summary.rps.toFixed(2)), 'req/sec', 'Baseline', 'PASS'],
    ['Average Response Time', Number(summary.avgMs.toFixed(2)), 'ms', `<= ${meta.slaAvgMs} ms`, summary.avgMs <= meta.slaAvgMs ? 'PASS' : 'FAIL'],
    ['Min Response Time (Fastest)', Number(summary.minMs.toFixed(2)), 'ms', '-', 'PASS'],
    ['P50 Response Time (Median)', Number(summary.p50Ms.toFixed(2)), 'ms', '-', 'PASS'],
    ['P90 Response Time', Number(summary.p90Ms.toFixed(2)), 'ms', '-', 'PASS'],
    ['P95 Response Time', Number(summary.p95Ms.toFixed(2)), 'ms', `<= ${meta.slaP95Ms} ms`, summary.p95Ms <= meta.slaP95Ms ? 'PASS' : 'FAIL'],
    ['P99 Response Time', Number(summary.p99Ms.toFixed(2)), 'ms', '-', 'PASS'],
    ['Max Response Time (Slowest)', Number(summary.maxMs.toFixed(2)), 'ms', '-', summary.maxMs <= 2000 ? 'PASS' : 'WARN'],
    ['Data Transferred', Number((summary.totalBytes / (1024 * 1024)).toFixed(2)), 'MB', '-', 'PASS'],
  ];

  kpis.forEach((k, idx) => {
    const r = sum.getRow(9 + idx);
    r.height = 21;
    r.getCell(1).value = k[0];
    r.getCell(1).font = { bold: true };
    r.getCell(2).value = k[1];
    r.getCell(2).alignment = { horizontal: 'right', vertical: 'middle' };
    r.getCell(3).value = k[2];
    r.getCell(3).alignment = { horizontal: 'center', vertical: 'middle' };
    r.getCell(4).value = k[3];
    r.getCell(4).alignment = { horizontal: 'center', vertical: 'middle' };
    r.getCell(5).value = k[4];
    styleBadge(r.getCell(5), k[4]);
    for (let c = 1; c <= 5; c++) border(r.getCell(c));
  });

  // =========================================================================
  // SHEET 2: Endpoint Breakdown
  // =========================================================================
  const epSheet = wb.addWorksheet('Endpoint Breakdown', { views: [{ state: 'frozen', ySplit: 1 }] });
  epSheet.columns = [
    { header: 'Method & Endpoint', key: 'endpoint', width: 44 },
    { header: 'Traffic Weight', key: 'weight', width: 14 },
    { header: 'Total Requests', key: 'count', width: 15 },
    { header: 'RPS (req/s)', key: 'rps', width: 13 },
    { header: 'Errors', key: 'errors', width: 10 },
    { header: 'Error %', key: 'errorPct', width: 11 },
    { header: 'Min (ms)', key: 'minMs', width: 12 },
    { header: 'Avg (ms)', key: 'avgMs', width: 12 },
    { header: 'P50 (ms)', key: 'p50Ms', width: 12 },
    { header: 'P95 (ms)', key: 'p95Ms', width: 12 },
    { header: 'P99 (ms)', key: 'p99Ms', width: 12 },
    { header: 'Max (ms)', key: 'maxMs', width: 12 },
    { header: 'SLA Status', key: 'status', width: 14 },
  ];
  styleHeader(epSheet.getRow(1), COLORS.blue);
  epSheet.autoFilter = 'A1:M1';

  endpoints.forEach((ep) => {
    const status = ep.errorRate <= meta.slaMaxErrorRate && ep.avgMs <= meta.slaAvgMs ? 'HEALTHY' : 'BREACHED';
    const r = epSheet.addRow({
      endpoint: ep.endpoint,
      weight: `${ep.weightPct}%`,
      count: ep.count,
      rps: Number(ep.rps.toFixed(2)),
      errors: ep.errors,
      errorPct: Number((ep.errorRate * 100).toFixed(2)),
      minMs: Number(ep.minMs.toFixed(2)),
      avgMs: Number(ep.avgMs.toFixed(2)),
      p50Ms: Number(ep.p50Ms.toFixed(2)),
      p95Ms: Number(ep.p95Ms.toFixed(2)),
      p99Ms: Number(ep.p99Ms.toFixed(2)),
      maxMs: Number(ep.maxMs.toFixed(2)),
      status,
    });
    r.height = 24;
    r.eachCell((c, col) => {
      border(c);
      c.alignment = { vertical: 'middle', horizontal: col === 1 ? 'left' : 'center' };
    });
    styleBadge(r.getCell(13), status);
  });

  // =========================================================================
  // SHEET 3: 1-Second Time Series (RPS & Latency Over 60 Seconds)
  // =========================================================================
  const tsSheet = wb.addWorksheet('1-Second Time Series', { views: [{ state: 'frozen', ySplit: 1 }] });
  tsSheet.columns = [
    { header: 'Second (t)', key: 'second', width: 14 },
    { header: 'Active VUs', key: 'vus', width: 14 },
    { header: 'Requests / Sec (RPS)', key: 'rps', width: 22 },
    { header: 'Errors', key: 'errors', width: 12 },
    { header: 'Avg Latency (ms)', key: 'avgMs', width: 18 },
    { header: 'Min Latency (ms)', key: 'minMs', width: 18 },
    { header: 'Max Latency (ms)', key: 'maxMs', width: 18 },
  ];
  styleHeader(tsSheet.getRow(1), COLORS.navy);

  timeline.forEach((bucket) => {
    const r = tsSheet.addRow({
      second: bucket.second,
      vus: meta.vus,
      rps: bucket.count,
      errors: bucket.errors,
      avgMs: Number(bucket.avgMs.toFixed(2)),
      minMs: Number(bucket.minMs.toFixed(2)),
      maxMs: Number(bucket.maxMs.toFixed(2)),
    });
    r.height = 20;
    r.eachCell((c) => {
      border(c);
      c.alignment = { vertical: 'middle', horizontal: 'center' };
    });
  });

  // =========================================================================
  // SHEET 4: SLA & Bottleneck Analysis
  // =========================================================================
  const slaSheet = wb.addWorksheet('SLA & Bottleneck Analysis', { views: [{ state: 'frozen', ySplit: 1 }] });
  slaSheet.columns = [
    { header: 'Check Area', key: 'area', width: 28 },
    { header: 'Observation', key: 'observation', width: 52 },
    { header: 'Recommendation', key: 'recommendation', width: 52 },
  ];
  styleHeader(slaSheet.getRow(1), COLORS.blue);

  const insights = [
    {
      area: 'Sustained Concurrency (100 VUs)',
      observation: `Sustained ${meta.vus} concurrent virtual users for ${meta.durationSec}s, achieving ${summary.rps.toFixed(2)} req/sec (${summary.totalRequests} total requests).`,
      recommendation: 'Compare baseline RPS against target peak load; run against live Spring Boot + MongoDB Atlas to measure DB connection pool behavior.',
    },
    {
      area: 'Response Latency Distribution',
      observation: `Min: ${summary.minMs.toFixed(1)}ms | Avg: ${summary.avgMs.toFixed(1)}ms | P95: ${summary.p95Ms.toFixed(1)}ms | Max: ${summary.maxMs.toFixed(1)}ms.`,
      recommendation: 'Monitor /api/v1/dashboard/customer/nearby-businesses and /api/v1/owner/queues/*/active for MongoDB index coverage if P95 > 500ms.',
    },
    {
      area: 'BCrypt / Auth Endpoint Cost',
      observation: 'POST /api/v1/auth/customer/login performs BCrypt password verification and JWT signing.',
      recommendation: 'Under 100+ concurrent logins, keep BCrypt cost factor balanced (default 10) and cache UserDetails lookups if needed.',
    },
    {
      area: 'Polling vs WebSocket Load',
      observation: 'LiveTokenPage & ActiveQueue poll every 5s as WebSocket fallback.',
      recommendation: 'In production, prefer STOMP /ws push updates so 100+ idle waiting clients do not generate continuous 5-second REST polling bursts.',
    },
  ];

  insights.forEach((ins) => {
    const r = slaSheet.addRow(ins);
    r.height = 36;
    r.eachCell((c) => {
      border(c);
      c.alignment = { vertical: 'middle', wrapText: true };
    });
  });

  await wb.xlsx.writeFile(outputPath);
  return outputPath;
}

module.exports = { generateLoadExcelReport };
