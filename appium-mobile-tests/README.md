# SmartQueue — Appium Mobile E2E Test Suite (Node.js)

Dedicated Node.js + Appium 2 + WebdriverIO automation project for `../smartqueue-mobile` (Android UiAutomator2 & iOS XCUITest), with multi-sheet Excel Analysis report generation.

## Folder Structure
- `config/capabilities.js` — Android (`UiAutomator2`) and iOS (`XCUITest`) Appium capabilities
- `helpers/mobileDriver.js` — Cross-platform text/placeholder locators, waits, alert dismissal, and failure screenshots
- `helpers/excelReporter.js` — Generates `reports/SmartQueue_Mobile_Appium_Report.xlsx`
- `specs/01-auth-onboarding.spec.js` — `RoleSelectionScreen`, `LoginScreen`, `RegisterScreen`, `OtpScreen`
- `specs/02-customer-e2e.spec.js` — `CustomerDashboard`, `ScanQrScreen`, `CustomerJoinQueueScreen`, `LiveTokenScreen`, `CustomerHistoryScreen`, `CustomerProfileScreen`
- `specs/03-owner-e2e.spec.js` — `OwnerDashboard`, `QueueManagementScreen`, `CreateQueueScreen`, `ActiveQueueScreen`, `QueueQRModal`, `RecoveryQueueScreen`, `QueueHistoryScreen`
- `run-mobile-e2e.js` — Main runner orchestrator

## Setup & Execution

```bash
cd appium-mobile-tests
npm install
```

### 1. Dry-Run (Validate specs & generate Excel template without device)
```bash
npm run test:dry
```

### 2. Live Android / iOS Execution
1. Install Appium 2 and drivers:
   ```bash
   npm install -g appium
   appium driver install uiautomator2
   ```
2. Start Appium server:
   ```bash
   appium
   ```
3. Boot Android Emulator (`emulator-5554`) with SmartQueue APK/Expo Dev Build installed, copy `.env.example` to `.env`, and run:
   ```bash
   npm run test:android
   ```
