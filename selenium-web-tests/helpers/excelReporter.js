const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

const COLORS = {
  navy: 'FF1E293B',
  indigo: 'FF4F46E5',
  slateLight: 'FFF1F5F9',
  white: 'FFFFFFFF',
  border: 'FFCBD5E1',
  passBg: 'FFDCFCE7',
  passFg: 'FF166534',
  failBg: 'FFFEE2E2',
  failFg: 'FF991B1B',
  skipBg: 'FFFEF3C7',
  skipFg: 'FF92400E',
  headerText: 'FFFFFFFF',
};

function applyBorder(cell) {
  cell.border = {
    top: { style: 'thin', color: { argb: COLORS.border } },
    left: { style: 'thin', color: { argb: COLORS.border } },
    bottom: { style: 'thin', color: { argb: COLORS.border } },
    right: { style: 'thin', color: { argb: COLORS.border } },
  };
}

function styleHeaderRow(row, bgColor = COLORS.navy) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
    cell.font = { bold: true, color: { argb: COLORS.headerText }, size: 11 };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    applyBorder(cell);
  });
}

function styleStatusCell(cell, status) {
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

async function generateExcelReport({
  results,
  meta,
  routeCoverage,
  outputPath,
}) {
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SmartQueue E2E Automation';
  workbook.created = new Date();

  const detailCount = results.length;
  const lastDetailRow = Math.max(2, detailCount + 1);

  // =========================================================================
  // SHEET 1: Executive Summary
  // =========================================================================
  const summarySheet = workbook.addWorksheet('Executive Summary', {
    views: [{ showGridLines: true }],
  });
  summarySheet.columns = [
    { width: 32 },
    { width: 22 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
    { width: 18 },
    { width: 22 },
  ];

  // Title banner
  summarySheet.mergeCells('A1:G1');
  const titleCell = summarySheet.getCell('A1');
  titleCell.value = meta.title || 'SmartQueue — End-to-End Test Execution & Excel Analysis Report';
  titleCell.font = { bold: true, size: 16, color: { argb: COLORS.white } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.indigo } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  summarySheet.getRow(1).height = 36;

  // Run Metadata
  const metaRows = [
    ['Execution Mode', meta.mode || 'Live', 'Executed At', meta.executedAt || new Date().toISOString()],
    ['Target URL', meta.baseUrl || 'http://localhost:5173', 'Browser / Driver', meta.platform || 'Chrome (Selenium WebDriver)'],
    ['Total Execution Time (s)', Number((meta.totalDurationMs / 1000).toFixed(2)), 'Deployable Gate', meta.deployGate || 'CHECK KPIs'],
  ];

  metaRows.forEach((m, idx) => {
    const r = summarySheet.getRow(3 + idx);
    r.height = 22;
    r.getCell(1).value = m[0];
    r.getCell(1).font = { bold: true };
    r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateLight } };
    r.getCell(2).value = m[1];
    r.getCell(3).value = m[2];
    r.getCell(3).font = { bold: true };
    r.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateLight } };
    summarySheet.mergeCells(`D${3 + idx}:G${3 + idx}`);
    r.getCell(4).value = m[3];
    for (let c = 1; c <= 7; c++) applyBorder(r.getCell(c));
  });

  // KPI Section
  summarySheet.getCell('A7').value = 'Overall Test Execution KPIs (Formula-Driven)';
  summarySheet.getCell('A7').font = { bold: true, size: 13, color: { argb: COLORS.navy } };

  const kpiHeader = summarySheet.getRow(8);
  kpiHeader.values = ['Metric', 'Formula / Value', 'Notes'];
  summarySheet.mergeCells('C8:G8');
  styleHeaderRow(kpiHeader);

  const kpiData = [
    ['Total Test Cases Executed', { formula: `COUNTA('Detailed Test Results'!A2:A${lastDetailRow})` }, 'Total unique E2E scenarios executed'],
    ['Passed', { formula: `COUNTIF('Detailed Test Results'!I2:I${lastDetailRow},"PASS")` }, 'Scenarios meeting expected assertions'],
    ['Failed', { formula: `COUNTIF('Detailed Test Results'!I2:I${lastDetailRow},"FAIL")` }, 'Scenarios with assertion or runtime errors'],
    ['Skipped / Blocked', { formula: `COUNTIF('Detailed Test Results'!I2:I${lastDetailRow},"SKIP")` }, 'Scenarios skipped due to env prerequisites'],
    ['Pass Rate (%)', { formula: `IF(B9=0,0,B10/B9)` }, 'Target >= 95% for release readiness', '0.0%'],
    ['P0 Critical Failures', { formula: `COUNTIFS('Detailed Test Results'!C2:C${lastDetailRow},"P0",'Detailed Test Results'!I2:I${lastDetailRow},"FAIL")` }, 'Must be 0 for production deployment'],
    ['Average Case Duration (ms)', { formula: `IF(B9=0,0,AVERAGE('Detailed Test Results'!J2:J${lastDetailRow}))` }, 'Mean execution latency per test case', '#,##0'],
  ];

  kpiData.forEach((item, idx) => {
    const rowNum = 9 + idx;
    const row = summarySheet.getRow(rowNum);
    row.height = 21;
    row.getCell(1).value = item[0];
    row.getCell(1).font = { bold: true };
    row.getCell(2).value = item[1];
    row.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
    if (item[3]) row.getCell(2).numFmt = item[3];
    if (item[0] === 'Passed') styleStatusCell(row.getCell(2), 'PASS');
    if (item[0] === 'Failed' || item[0] === 'P0 Critical Failures') {
      const hasFailures = results.some((r) => r.status === 'FAIL' && (item[0] === 'Failed' || r.priority === 'P0'));
      styleStatusCell(row.getCell(2), hasFailures ? 'FAIL' : 'PASS');
    }
    summarySheet.mergeCells(`C${rowNum}:G${rowNum}`);
    row.getCell(3).value = item[2];
    for (let c = 1; c <= 7; c++) applyBorder(row.getCell(c));
  });

  // Module-Wise Breakdown
  const modTitleRow = 18;
  summarySheet.getCell(`A${modTitleRow}`).value = 'Module-Wise Analysis Breakdown';
  summarySheet.getCell(`A${modTitleRow}`).font = { bold: true, size: 13, color: { argb: COLORS.navy } };

  const modHeader = summarySheet.getRow(modTitleRow + 1);
  modHeader.values = ['Module Name', 'Total', 'Passed', 'Failed', 'Skipped', 'Pass Rate (%)', 'Avg Duration (ms)'];
  styleHeaderRow(modHeader, COLORS.indigo);

  const modules = [...new Set(results.map((r) => r.module))];
  modules.forEach((mod, idx) => {
    const rowNum = modTitleRow + 2 + idx;
    const row = summarySheet.getRow(rowNum);
    row.height = 21;
    row.getCell(1).value = mod;
    row.getCell(1).font = { bold: true };
    row.getCell(2).value = { formula: `COUNTIF('Detailed Test Results'!B2:B${lastDetailRow},A${rowNum})` };
    row.getCell(3).value = { formula: `COUNTIFS('Detailed Test Results'!B2:B${lastDetailRow},A${rowNum},'Detailed Test Results'!I2:I${lastDetailRow},"PASS")` };
    row.getCell(4).value = { formula: `COUNTIFS('Detailed Test Results'!B2:B${lastDetailRow},A${rowNum},'Detailed Test Results'!I2:I${lastDetailRow},"FAIL")` };
    row.getCell(5).value = { formula: `COUNTIFS('Detailed Test Results'!B2:B${lastDetailRow},A${rowNum},'Detailed Test Results'!I2:I${lastDetailRow},"SKIP")` };
    row.getCell(6).value = { formula: `IF(B${rowNum}=0,0,C${rowNum}/B${rowNum})` };
    row.getCell(6).numFmt = '0.0%';
    row.getCell(7).value = { formula: `IF(B${rowNum}=0,0,AVERAGEIF('Detailed Test Results'!B2:B${lastDetailRow},A${rowNum},'Detailed Test Results'!J2:J${lastDetailRow}))` };
    row.getCell(7).numFmt = '#,##0';
    for (let c = 1; c <= 7; c++) {
      applyBorder(row.getCell(c));
      if (c > 1) row.getCell(c).alignment = { horizontal: 'center', vertical: 'middle' };
    }
  });

  // Priority Breakdown
  const prioStart = modTitleRow + modules.length + 4;
  summarySheet.getCell(`A${prioStart}`).value = 'Priority & Release Gate Breakdown';
  summarySheet.getCell(`A${prioStart}`).font = { bold: true, size: 13, color: { argb: COLORS.navy } };

  const prioHeader = summarySheet.getRow(prioStart + 1);
  prioHeader.values = ['Priority', 'Total', 'Passed', 'Failed', 'Skipped', 'Pass Rate (%)', 'Visual Health Bar'];
  styleHeaderRow(prioHeader, COLORS.navy);

  ['P0', 'P1', 'P2', 'P3'].forEach((prio, idx) => {
    const rowNum = prioStart + 2 + idx;
    const row = summarySheet.getRow(rowNum);
    row.height = 21;
    row.getCell(1).value = prio;
    row.getCell(1).font = { bold: true };
    row.getCell(2).value = { formula: `COUNTIF('Detailed Test Results'!C2:C${lastDetailRow},A${rowNum})` };
    row.getCell(3).value = { formula: `COUNTIFS('Detailed Test Results'!C2:C${lastDetailRow},A${rowNum},'Detailed Test Results'!I2:I${lastDetailRow},"PASS")` };
    row.getCell(4).value = { formula: `COUNTIFS('Detailed Test Results'!C2:C${lastDetailRow},A${rowNum},'Detailed Test Results'!I2:I${lastDetailRow},"FAIL")` };
    row.getCell(5).value = { formula: `COUNTIFS('Detailed Test Results'!C2:C${lastDetailRow},A${rowNum},'Detailed Test Results'!I2:I${lastDetailRow},"SKIP")` };
    row.getCell(6).value = { formula: `IF(B${rowNum}=0,0,C${rowNum}/B${rowNum})` };
    row.getCell(6).numFmt = '0.0%';
    row.getCell(7).value = { formula: `REPT("█",ROUND(F${rowNum}*10,0))&REPT("░",10-ROUND(F${rowNum}*10,0))` };
    for (let c = 1; c <= 7; c++) {
      applyBorder(row.getCell(c));
      if (c > 1 && c < 7) row.getCell(c).alignment = { horizontal: 'center', vertical: 'middle' };
    }
  });

  // =========================================================================
  // SHEET 2: Detailed Test Results
  // =========================================================================
  const detailSheet = workbook.addWorksheet('Detailed Test Results', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  detailSheet.columns = [
    { header: 'Test ID', key: 'id', width: 12 },
    { header: 'Module', key: 'module', width: 26 },
    { header: 'Priority', key: 'priority', width: 10 },
    { header: 'Test Case Name', key: 'name', width: 34 },
    { header: 'Route / Screen', key: 'route', width: 28 },
    { header: 'Steps / Input Summary', key: 'steps', width: 42 },
    { header: 'Expected Result', key: 'expected', width: 38 },
    { header: 'Actual Result', key: 'actual', width: 38 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Duration (ms)', key: 'durationMs', width: 15 },
    { header: 'Error / Notes', key: 'error', width: 36 },
    { header: 'Screenshot Path', key: 'screenshot', width: 34 },
    { header: 'Timestamp', key: 'timestamp', width: 24 },
  ];
  styleHeaderRow(detailSheet.getRow(1));
  detailSheet.autoFilter = 'A1:M1';

  results.forEach((res) => {
    const row = detailSheet.addRow({
      id: res.id,
      module: res.module,
      priority: res.priority,
      name: res.name,
      route: res.route,
      steps: res.steps,
      expected: res.expected,
      actual: res.actual,
      status: res.status,
      durationMs: res.durationMs || 0,
      error: res.error || '',
      screenshot: res.screenshot || '',
      timestamp: res.timestamp || new Date().toISOString(),
    });
    row.height = 28;
    row.eachCell((cell, colNum) => {
      cell.alignment = { vertical: 'middle', wrapText: true, horizontal: colNum === 10 ? 'right' : 'left' };
      applyBorder(cell);
    });
    styleStatusCell(row.getCell(9), res.status);
  });

  // =========================================================================
  // SHEET 3: Failure & Defect Analysis
  // =========================================================================
  const defectSheet = workbook.addWorksheet('Failure & Defect Analysis', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  defectSheet.columns = [
    { header: 'Test ID', key: 'id', width: 12 },
    { header: 'Priority', key: 'priority', width: 10 },
    { header: 'Module', key: 'module', width: 24 },
    { header: 'Route / Screen', key: 'route', width: 26 },
    { header: 'Failure / Observation Summary', key: 'error', width: 48 },
    { header: 'Recommended Fix', key: 'remediation', width: 46 },
    { header: 'Screenshot', key: 'screenshot', width: 34 },
  ];
  styleHeaderRow(defectSheet.getRow(1), COLORS.failFg);

  const failures = results.filter((r) => r.status === 'FAIL' || r.status === 'SKIP');
  if (failures.length === 0) {
    const okRow = defectSheet.addRow({
      id: 'NONE',
      priority: '-',
      module: 'All Modules',
      route: 'All Routes',
      error: '0 execution failures observed in this test run.',
      remediation: 'Review static deployment checklist before production release.',
      screenshot: '-',
    });
    okRow.eachCell((c) => {
      applyBorder(c);
      c.alignment = { vertical: 'middle', wrapText: true };
    });
    styleStatusCell(okRow.getCell(1), 'PASS');
  } else {
    failures.forEach((f) => {
      const r = defectSheet.addRow({
        id: f.id,
        priority: f.priority,
        module: f.module,
        route: f.route,
        error: f.error || f.actual,
        remediation: f.remediation || 'Inspect failed selector, API response, or validation handler.',
        screenshot: f.screenshot || '',
      });
      r.height = 30;
      r.eachCell((c) => {
        applyBorder(c);
        c.alignment = { vertical: 'middle', wrapText: true };
      });
      styleStatusCell(r.getCell(1), f.status);
    });
  }

  // =========================================================================
  // SHEET 4: Coverage Matrix
  // =========================================================================
  if (Array.isArray(routeCoverage) && routeCoverage.length > 0) {
    const covSheet = workbook.addWorksheet('Coverage Matrix', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });
    covSheet.columns = [
      { header: 'Target Route / Screen', key: 'route', width: 34 },
      { header: 'User Role', key: 'role', width: 16 },
      { header: 'Covered By Test IDs', key: 'testIds', width: 28 },
      { header: 'Coverage Status', key: 'status', width: 18 },
    ];
    styleHeaderRow(covSheet.getRow(1), COLORS.indigo);

    routeCoverage.forEach((item) => {
      const matched = results.filter((r) => item.testIds.includes(r.id));
      let status = 'NOT RUN';
      if (matched.length > 0) {
        if (matched.some((m) => m.status === 'FAIL')) status = 'FAIL';
        else if (matched.every((m) => m.status === 'SKIP')) status = 'SKIP';
        else status = 'PASS';
      }
      const r = covSheet.addRow({
        route: item.route,
        role: item.role,
        testIds: item.testIds.join(', '),
        status,
      });
      r.height = 22;
      r.eachCell((c) => {
        applyBorder(c);
        c.alignment = { vertical: 'middle' };
      });
      styleStatusCell(r.getCell(4), status);
    });
  }

  await workbook.xlsx.writeFile(outputPath);
  return outputPath;
}

module.exports = { generateExcelReport };
