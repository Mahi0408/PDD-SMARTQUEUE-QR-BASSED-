# SmartQueue — Selenium Web E2E Test Suite (Node.js)

End-to-end Selenium WebDriver automation for the SmartQueue React Web Application (`../frontend`) with automated multi-sheet Excel Analysis report generation (`exceljs`).

## Structure
- `run-e2e.js` — Main test orchestrator & Excel report trigger
- `specs/webE2E.spec.js` — 33 end-to-end tests covering Launch, Customer/Owner OTP registration, Login, Customer Dashboard, QR Scanner, Public QR (`/q/:id`), Join Queue, Live Token & Exit, History, Profile, Owner Dashboard, Shop Management, Queue CRUD, Active Queue (Walk-In, Call Next, Complete, QR Modal), Recovery Queue, Analytics, Notifications, and Reports
- `helpers/browser.js` — Selenium Chrome WebDriver setup, smart waits, and failure screenshot capture
- `helpers/excelReporter.js` — Formula-driven 4-sheet Excel Analysis Report generator (`Executive Summary`, `Detailed Test Results`, `Failure & Defect Analysis`, `Coverage Matrix`)
- `helpers/mockBackend.js` — Self-contained local SPA + mock API server for `--local` offline CI verification

## Setup & Run

```bash
cd selenium-web-tests
npm install
```

### 1. Run against Live Frontend + Spring Boot Backend
Ensure `backend` (`:8080`) and `frontend` (`:5173`) are running, copy `.env.example` to `.env`, then run:
```bash
npm test
# or headless:
npm run test:headless
```

### 2. Run Self-Contained Local Verification (built `frontend/dist` + Mock API)
```bash
npm run test:local
```

## Output
- Excel Report: `reports/SmartQueue_Web_E2E_Analysis_Report.xlsx`
- Failure Screenshots: `reports/screenshots/*.png`
