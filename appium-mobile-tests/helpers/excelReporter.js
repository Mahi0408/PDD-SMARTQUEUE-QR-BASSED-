const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

const COLORS = {
  navy: 'FF0F172A',
  violet: 'FF7C3AED',
  slateLight: 'FFF1F5F9',
  white: 'FFFFFFFF',
  border: 'FFCBD5E1',
  passBg: 'FFDCFCE7',
  passFg: 'FF166534',
  failBg: 'FFFEE2E2',
  failFg: 'FF991B1B',
  skipBg: 'FFFEF3C7',
  skipFg: 'FF92400E',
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

function styleStatus(cell, status) {
  const s = String(status || '').toUpperCase();
  if (s === 'PASS') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.passBg } };
    cell.font = { bold: true, color: { argb: COLORS.passFg } };
  } else if (s === 'FAIL') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.failBg } };
    cell.font = { bold: true, color: { argb: COLORS.failFg } };
  } else {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.skipBg } };
    cell.font = { bold: true, color: { argb: COLORS.skipFg } };
  }
  cell.alignment = { vertical: 'middle', horizontal: 'center' };
}

async function generateMobileExcelReport({ results, screenCoverage, meta, outputPath }) {
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = 'SmartQueue Appium Mobile Automation';
  wb.created = new Date();
  const lastRow = Math.max(2, results.length + 1);

  // Sheet 1: Executive Summary
  const sum = wb.addWorksheet('Executive Summary');
  sum.columns = [
    { width: 32 },
    { width: 22 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
    { width: 18 },
    { width: 24 },
  ];

  sum.mergeCells('A1:G1');
  const title = sum.getCell('A1');
  title.value = 'SmartQueue Mobile App — Appium E2E & Excel Analysis Report';
  title.font = { bold: true, size: 16, color: { argb: COLORS.white } };
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.violet } };
  title.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sum.getRow(1).height = 36;

  const metaPairs = [
    ['Platform / Driver', meta.platform, 'Executed At', meta.executedAt],
    ['Appium Server', meta.appiumServer, 'Execution Mode', meta.mode],
    ['Total Duration (s)', Number((meta.totalDurationMs / 1000).toFixed(2)), 'Release Gate', meta.deployGate],
  ];
  metaPairs.forEach((m, idx) => {
    const r = sum.getRow(3 + idx);
    r.height = 22;
    r.getCell(1).value = m[0];
    r.getCell(1).font = { bold: true };
    r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateLight } };
    r.getCell(2).value = m[1];
    r.getCell(3).value = m[2];
    r.getCell(3).font = { bold: true };
    r.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateLight } };
    sum.mergeCells(`D${3 + idx}:G${3 + idx}`);
    r.getCell(4).value = m[3];
    for (let c = 1; c <= 7; c++) border(r.getCell(c));
  });

  sum.getCell('A7').value = 'Overall Mobile E2E KPIs';
  sum.getCell('A7').font = { bold: true, size: 13, color: { argb: COLORS.navy } };
  const kpiHead = sum.getRow(8);
  kpiHead.values = ['Metric', 'Formula / Value', 'Notes'];
  sum.mergeCells('C8:G8');
  styleHeader(kpiHead);

  const kpis = [
    ['Total Mobile Test Cases', { formula: `COUNTA('Detailed Test Results'!A2:A${lastRow})` }, 'Total Appium test cases in suite'],
    ['Passed', { formula: `COUNTIF('Detailed Test Results'!I2:I${lastRow},"PASS")` }, 'Verified on mobile target'],
    ['Failed', { formula: `COUNTIF('Detailed Test Results'!I2:I${lastRow},"FAIL")` }, 'Failed assertions or element lookups'],
    ['Skipped (Dry-Run / No Device)', { formula: `COUNTIF('Detailed Test Results'!I2:I${lastRow},"SKIP")` }, 'Skipped when Appium device not attached'],
    ['Pass Rate (%)', { formula: `IF(B9=0,0,B10/B9)` }, 'Target >= 95%', '0.0%'],
  ];

  kpis.forEach((k, idx) => {
    const rn = 9 + idx;
    const r = sum.getRow(rn);
    r.height = 21;
    r.getCell(1).value = k[0];
    r.getCell(1).font = { bold: true };
    r.getCell(2).value = k[1];
    r.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
    if (k[3]) r.getCell(2).numFmt = k[3];
    sum.mergeCells(`C${rn}:G${rn}`);
    r.getCell(3).value = k[2];
    for (let c = 1; c <= 7; c++) border(r.getCell(c));
  });

  // Module breakdown
  const modRow = 16;
  sum.getCell(`A${modRow}`).value = 'Module Breakdown Analysis';
  sum.getCell(`A${modRow}`).font = { bold: true, size: 13, color: { argb: COLORS.navy } };
  const modHeader = sum.getRow(modRow + 1);
  modHeader.values = ['Module', 'Total', 'Passed', 'Failed', 'Skipped', 'Pass Rate (%)', 'Avg Duration (ms)'];
  styleHeader(modHeader, COLORS.violet);

  const modules = [...new Set(results.map((r) => r.module))];
  modules.forEach((mod, idx) => {
    const rn = modRow + 2 + idx;
    const r = sum.getRow(rn);
    r.height = 21;
    r.getCell(1).value = mod;
    r.getCell(1).font = { bold: true };
    r.getCell(2).value = { formula: `COUNTIF('Detailed Test Results'!B2:B${lastRow},A${rn})` };
    r.getCell(3).value = { formula: `COUNTIFS('Detailed Test Results'!B2:B${lastRow},A${rn},'Detailed Test Results'!I2:I${lastRow},"PASS")` };
    r.getCell(4).value = { formula: `COUNTIFS('Detailed Test Results'!B2:B${lastRow},A${rn},'Detailed Test Results'!I2:I${lastRow},"FAIL")` };
    r.getCell(5).value = { formula: `COUNTIFS('Detailed Test Results'!B2:B${lastRow},A${rn},'Detailed Test Results'!I2:I${lastRow},"SKIP")` };
    r.getCell(6).value = { formula: `IF(B${rn}=0,0,C${rn}/B${rn})` };
    r.getCell(6).numFmt = '0.0%';
    r.getCell(7).value = { formula: `IF(B${rn}=0,0,AVERAGEIF('Detailed Test Results'!B2:B${lastRow},A${rn},'Detailed Test Results'!J2:J${lastRow}))` };
    r.getCell(7).numFmt = '#,##0';
    for (let c = 1; c <= 7; c++) {
      border(r.getCell(c));
      if (c > 1) r.getCell(c).alignment = { horizontal: 'center', vertical: 'middle' };
    }
  });

  // Sheet 2: Detailed Test Results
  const det = wb.addWorksheet('Detailed Test Results', { views: [{ state: 'frozen', ySplit: 1 }] });
  det.columns = [
    { header: 'Test ID', key: 'id', width: 12 },
    { header: 'Module', key: 'module', width: 26 },
    { header: 'Priority', key: 'priority', width: 10 },
    { header: 'Test Case Name', key: 'name', width: 34 },
    { header: 'Screen Name', key: 'screen', width: 28 },
    { header: 'Steps / Actions', key: 'steps', width: 42 },
    { header: 'Expected Result', key: 'expected', width: 38 },
    { header: 'Actual Result', key: 'actual', width: 38 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Duration (ms)', key: 'durationMs', width: 15 },
    { header: 'Error / Notes', key: 'error', width: 36 },
    { header: 'Screenshot', key: 'screenshot', width: 34 },
    { header: 'Timestamp', key: 'timestamp', width: 24 },
  ];
  styleHeader(det.getRow(1));
  det.autoFilter = 'A1:M1';

  results.forEach((res) => {
    const r = det.addRow({
      id: res.id,
      module: res.module,
      priority: res.priority,
      name: res.name,
      screen: res.screen,
      steps: res.steps,
      expected: res.expected,
      actual: res.actual,
      status: res.status,
      durationMs: res.durationMs || 0,
      error: res.error || '',
      screenshot: res.screenshot || '',
      timestamp: res.timestamp || new Date().toISOString(),
    });
    r.height = 28;
    r.eachCell((c, col) => {
      c.alignment = { vertical: 'middle', wrapText: true, horizontal: col === 10 ? 'right' : 'left' };
      border(c);
    });
    styleStatus(r.getCell(9), res.status);
  });

  // Sheet 3: Screen Coverage Matrix
  const cov = wb.addWorksheet('Screen Coverage Matrix', { views: [{ state: 'frozen', ySplit: 1 }] });
  cov.columns = [
    { header: 'React Native Screen', key: 'screen', width: 32 },
    { header: 'Role / Stack', key: 'role', width: 16 },
    { header: 'Test IDs', key: 'testIds', width: 28 },
    { header: 'Status', key: 'status', width: 16 },
  ];
  styleHeader(cov.getRow(1), COLORS.violet);

  screenCoverage.forEach((sc) => {
    const matched = results.filter((r) => sc.testIds.includes(r.id));
    let status = 'NOT RUN';
    if (matched.length > 0) {
      if (matched.some((m) => m.status === 'FAIL')) status = 'FAIL';
      else if (matched.every((m) => m.status === 'SKIP')) status = 'SKIP';
      else status = 'PASS';
    }
    const r = cov.addRow({
      screen: sc.screen,
      role: sc.role,
      testIds: sc.testIds.join(', '),
      status,
    });
    r.height = 22;
    r.eachCell((c) => {
      border(c);
      c.alignment = { vertical: 'middle' };
    });
    styleStatus(r.getCell(4), status);
  });

  await wb.xlsx.writeFile(outputPath);
  return outputPath;
}

module.exports = { generateMobileExcelReport };
