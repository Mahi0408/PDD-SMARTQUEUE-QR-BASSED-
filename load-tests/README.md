# SmartQueue — Baseline / Load Testing Suite (Node.js & k6)

Baseline performance and concurrency suite simulating **300 concurrent virtual users continuously for 1 minute (60s)** against SmartQueue, measuring **Requests per second (RPS)** and **Response Time (Average, Min, Max, P50, P90, P95, P99)** and exporting a 4-sheet **Excel Analysis Report**.

## Files
- `run-load-test.js` — Node.js 300-VU concurrent load generator (HTTP keep-alive pool, weighted traffic mix, 1s time-series buckets)
- `helpers/excelLoadReporter.js` — Exports `reports/SmartQueue_Baseline_Load_Report.xlsx` (`Baseline Summary`, `Endpoint Breakdown`, `1-Second Time Series`, `SLA & Bottleneck Analysis`)
- `k6/smartqueue-baseline.js` — Optional Grafana k6 script (`300` VUs, `1m` duration)

## Setup & Execution

```bash
cd load-tests
npm install
```

### 1. Run 300 VUs for 1 Minute against Live Spring Boot Backend (`:8080`)
```bash
copy .env.example .env
npm test
```

### 2. Run 300 VUs for 1 Minute in Local Mock Verification Mode
```bash
npm run test:local
```

### 3. Run via Grafana k6 (optional)
```bash
k6 run k6/smartqueue-baseline.js
```
