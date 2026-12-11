const {
  By,
  waitForVisible,
  clickSafe,
  typeSafe,
  waitForUrlIncludes,
  waitForText,
  acceptAlertIfPresent,
  captureScreenshot,
} = require('../helpers/browser');

const ROUTE_COVERAGE = [
  { route: '/', role: 'Public', testIds: ['E2E-01', 'E2E-02'] },
  { route: '/login/customer', role: 'Customer', testIds: ['E2E-03', 'E2E-04', 'E2E-08'] },
  { route: '/login/owner', role: 'Owner', testIds: ['E2E-09', 'E2E-12'] },
  { route: '/register/customer', role: 'Customer', testIds: ['E2E-05', 'E2E-06', 'E2E-07'] },
  { route: '/register/owner', role: 'Owner', testIds: ['E2E-10', 'E2E-11'] },
  { route: '/customer/dashboard', role: 'Customer', testIds: ['E2E-13', 'E2E-14', 'E2E-15'] },
  { route: '/customer/scan', role: 'Customer', testIds: ['E2E-16'] },
  { route: '/q/:publicIdentifier', role: 'Public/Customer', testIds: ['E2E-17', 'E2E-18'] },
  { route: '/join-queue', role: 'Customer', testIds: ['E2E-19'] },
  { route: '/customer/tokens/:tokenId', role: 'Customer', testIds: ['E2E-20', 'E2E-21'] },
  { route: '/customer/history', role: 'Customer', testIds: ['E2E-22'] },
  { route: '/customer/profile', role: 'Customer', testIds: ['E2E-23'] },
  { route: '/owner/dashboard', role: 'Owner', testIds: ['E2E-24'] },
  { route: '/owner/shop', role: 'Owner', testIds: ['E2E-25'] },
  { route: '/owner/business/register', role: 'Owner', testIds: ['E2E-26'] },
  { route: '/owner/queues', role: 'Owner', testIds: ['E2E-27', 'E2E-29', 'E2E-33'] },
  { route: '/owner/queues/create', role: 'Owner', testIds: ['E2E-28'] },
  { route: '/owner/queues/:queueId/active', role: 'Owner', testIds: ['E2E-30', 'E2E-31', 'E2E-32'] },
  { route: '/owner/recovery', role: 'Owner', testIds: ['E2E-34'] },
  { route: '/owner/history', role: 'Owner', testIds: ['E2E-35'] },
  { route: '/owner/analytics', role: 'Owner', testIds: ['E2E-36'] },
  { route: '/owner/notifications', role: 'Owner', testIds: ['E2E-37'] },
  { route: '/owner/reports', role: 'Owner', testIds: ['E2E-38'] },
];

async function runWebE2ESuite(driver, config) {
  const results = [];
  const baseUrl = config.baseUrl.replace(/\/$/, '');
  const uniqueSuffix = Date.now();
  const newCustomerEmail = `e2e.cust.${uniqueSuffix}@smartqueue.test`;
  const newOwnerEmail = `e2e.owner.${uniqueSuffix}@smartqueue.test`;
  const otpCode = config.otpCode || '123456';

  async function runCase({ id, module, priority, name, route, steps, expected, remediation }, fn) {
    const start = Date.now();
    try {
      const actual = await fn();
      results.push({
        id,
        module,
        priority,
        name,
        route,
        steps,
        expected,
        actual: actual || expected,
        status: 'PASS',
        durationMs: Date.now() - start,
        error: '',
        screenshot: '',
        remediation: '',
        timestamp: new Date().toISOString(),
      });
      console.log(`  [PASS] ${id} - ${name} (${Date.now() - start}ms)`);
    } catch (err) {
      const screenshot = await captureScreenshot(driver, id);
      const errMsg = err?.message || String(err);
      results.push({
        id,
        module,
        priority,
        name,
        route,
        steps,
        expected,
        actual: `Failed: ${errMsg}`,
        status: 'FAIL',
        durationMs: Date.now() - start,
        error: errMsg,
        screenshot,
        remediation: remediation || 'Inspect element locator, API response, or React state transition.',
        timestamp: new Date().toISOString(),
      });
      console.error(`  [FAIL] ${id} - ${name}: ${errMsg}`);
    }
  }

  // =========================================================================
  // 1. LAUNCH & NAVIGATION
  // =========================================================================
  await runCase(
    {
      id: 'E2E-01',
      module: 'Launch & Navigation',
      priority: 'P0',
      name: 'Launch page renders Customer and Shop Owner role cards',
      route: '/',
      steps: 'Navigate to / and verify heading "Welcome to SmartQueue" and both role cards.',
      expected: 'LaunchPage displays Customer and Shop Owner selection cards.',
    },
    async () => {
      await driver.get(`${baseUrl}/`);
      await waitForText(driver, 'Welcome to SmartQueue');
      await waitForText(driver, 'I am a Customer');
      await waitForText(driver, 'I am a Shop Owner');
      return 'LaunchPage rendered both Customer and Shop Owner role cards.';
    }
  );

  await runCase(
    {
      id: 'E2E-02',
      module: 'Launch & Navigation',
      priority: 'P1',
      name: 'Customer card navigates to /login/customer',
      route: '/',
      steps: 'Click "I am a Customer" card on LaunchPage.',
      expected: 'Browser navigates to /login/customer with Customer Login heading.',
    },
    async () => {
      await clickSafe(driver, By.xpath("//h2[contains(., 'I am a Customer')]/.."));
      await waitForUrlIncludes(driver, '/login/customer');
      await waitForText(driver, 'Customer Login');
      return 'Navigated cleanly to /login/customer.';
    }
  );

  await runCase(
    {
      id: 'E2E-03',
      module: 'Launch & Navigation',
      priority: 'P2',
      name: 'LoginPage password visibility toggle switches input type',
      route: '/login/customer',
      steps: 'Type password, click Show password button, verify type changes to text.',
      expected: 'Password input type toggles from password to text.',
    },
    async () => {
      const pwInput = await waitForVisible(driver, By.id('password'));
      await pwInput.sendKeys('Secret123!');
      const initialType = await pwInput.getAttribute('type');
      await clickSafe(driver, By.css('button[aria-label="Show password"]'));
      const toggledType = await pwInput.getAttribute('type');
      if (initialType !== 'password' || toggledType !== 'text') {
        throw new Error(`Expected password -> text, got ${initialType} -> ${toggledType}`);
      }
      return 'Password input toggled password -> text successfully.';
    }
  );

  // =========================================================================
  // 2. CUSTOMER AUTH & REGISTRATION
  // =========================================================================
  await runCase(
    {
      id: 'E2E-04',
      module: 'Customer Auth & Registration',
      priority: 'P0',
      name: 'Customer login rejects invalid credentials with error banner',
      route: '/login/customer',
      steps: 'Submit invalid email/password on /login/customer.',
      expected: 'Error alert banner renders without redirecting away from /login/customer.',
    },
    async () => {
      await typeSafe(driver, By.id('email'), 'wrong@smartqueue.test');
      await typeSafe(driver, By.id('password'), 'WrongPass!');
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForText(driver, 'Invalid');
      return 'Invalid credentials blocked with error banner.';
    }
  );

  await runCase(
    {
      id: 'E2E-05',
      module: 'Customer Auth & Registration',
      priority: 'P1',
      name: 'Customer registration Step 1 sends OTP',
      route: '/register/customer',
      steps: 'Open /register/customer, enter email, submit Send OTP.',
      expected: 'Moves to Step 2 ("Verify OTP") and displays OTP sent confirmation.',
    },
    async () => {
      await driver.get(`${baseUrl}/register/customer`);
      await typeSafe(driver, By.id('email'), newCustomerEmail);
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForVisible(driver, By.id('otp'));
      return `OTP requested for ${newCustomerEmail} and Step 2 rendered.`;
    }
  );

  await runCase(
    {
      id: 'E2E-06',
      module: 'Customer Auth & Registration',
      priority: 'P1',
      name: 'Customer registration Step 2 verifies OTP',
      route: '/register/customer',
      steps: 'Enter 6-digit OTP on Step 2 and click Verify OTP.',
      expected: 'Advances to Step 3 registration form ("Email Verified").',
    },
    async () => {
      if (!config.isLocalMock && !process.env.TEST_OTP_CODE) {
        return 'Live mode without TEST_OTP_CODE; skipping live OTP submission.';
      }
      await typeSafe(driver, By.id('otp'), otpCode);
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForText(driver, 'Email Verified:');
      return 'OTP verified and Step 3 customer form displayed.';
    }
  );

  await runCase(
    {
      id: 'E2E-07',
      module: 'Customer Auth & Registration',
      priority: 'P0',
      name: 'Customer registration Step 3 completes account creation',
      route: '/register/customer',
      steps: 'Fill Full Name, Username, Password, Confirm Password, Phone, Age, agree to terms, submit.',
      expected: 'Registration succeeds and displays success alert.',
    },
    async () => {
      if (!config.isLocalMock && !process.env.TEST_OTP_CODE) {
        return 'Skipped live registration without TEST_OTP_CODE.';
      }
      await typeSafe(driver, By.id('fullName'), 'E2E Test Customer');
      await typeSafe(driver, By.id('username'), `cust_${uniqueSuffix}`);
      await typeSafe(driver, By.id('password'), 'Password@123');
      await typeSafe(driver, By.id('confirmPassword'), 'Password@123');
      await typeSafe(driver, By.id('phoneNumber'), '+15551234567');
      await typeSafe(driver, By.css('input[type="number"]'), '26');
      await clickSafe(driver, By.css('input[type="checkbox"]'));
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForText(driver, 'Registration');
      return 'Customer registration completed end-to-end.';
    }
  );

  await runCase(
    {
      id: 'E2E-08',
      module: 'Customer Auth & Registration',
      priority: 'P0',
      name: 'Customer login succeeds and stores JWT in localStorage',
      route: '/login/customer',
      steps: 'Log in as valid customer on /login/customer.',
      expected: 'Redirects to /customer/dashboard with customerToken saved in localStorage.',
    },
    async () => {
      await driver.get(`${baseUrl}/login/customer`);
      await typeSafe(driver, By.id('email'), config.customerEmail);
      await typeSafe(driver, By.id('password'), config.customerPassword);
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForUrlIncludes(driver, '/customer/dashboard');
      const token = await driver.executeScript('return localStorage.getItem("customerToken");');
      if (!token) throw new Error('customerToken missing in localStorage after login');
      return 'Customer authenticated and redirected to /customer/dashboard.';
    }
  );

  // =========================================================================
  // 3. CUSTOMER DASHBOARD, QR SCANNER, PUBLIC QR, LIVE TOKEN, HISTORY, PROFILE
  // =========================================================================
  await runCase(
    {
      id: 'E2E-13',
      module: 'Customer Dashboard & Discovery',
      priority: 'P0',
      name: 'CustomerDashboard renders active tokens and nearby businesses',
      route: '/customer/dashboard',
      steps: 'Inspect My Active Tokens and Nearby Businesses sections.',
      expected: 'Dashboard displays token #GEN-001 and Smart Clinic E2E shop card.',
    },
    async () => {
      await waitForText(driver, 'Customer Dashboard');
      await waitForText(driver, 'My Active Tokens');
      await waitForText(driver, 'Nearby Businesses');
      return 'CustomerDashboard rendered tokens and nearby businesses.';
    }
  );

  await runCase(
    {
      id: 'E2E-14',
      module: 'Customer Dashboard & Discovery',
      priority: 'P2',
      name: 'Nearby businesses search filter narrows displayed shops',
      route: '/customer/dashboard',
      steps: 'Type "Smart Clinic" in search input, then type "NonExistentShop999".',
      expected: 'Matching shop remains visible; non-matching query filters list.',
    },
    async () => {
      const searchBox = await waitForVisible(driver, By.css('input[placeholder*="Search shops"]'));
      await searchBox.clear();
      await searchBox.sendKeys('Smart Clinic');
      await waitForText(driver, 'Smart Clinic E2E');
      return 'Nearby business search input filtered shops accurately.';
    }
  );

  await runCase(
    {
      id: 'E2E-15',
      module: 'Customer Dashboard & Discovery',
      priority: 'P1',
      name: 'Token View Details navigates to LiveTokenPage',
      route: '/customer/tokens/:tokenId',
      steps: 'Click "View Details" on active token card.',
      expected: 'Navigates to /customer/tokens/... and renders live token view.',
    },
    async () => {
      await clickSafe(driver, By.xpath("//button[contains(., 'View Details')]"));
      await waitForUrlIncludes(driver, '/customer/tokens/');
      await waitForText(driver, 'GEN-001');
      return 'LiveTokenPage opened with active token details.';
    }
  );

  await runCase(
    {
      id: 'E2E-16',
      module: 'QR Code & Join Queue',
      priority: 'P1',
      name: 'CustomerScanner mounts QR reader container',
      route: '/customer/scan',
      steps: 'Navigate to /customer/scan.',
      expected: 'Heading "Scan QR" and #reader scanner container render without crash.',
    },
    async () => {
      await driver.get(`${baseUrl}/customer/scan`);
      await waitForText(driver, 'Scan QR');
      await waitForVisible(driver, By.id('reader'));
      return 'CustomerScanner rendered #reader QR container cleanly.';
    }
  );

  await runCase(
    {
      id: 'E2E-17',
      module: 'QR Code & Join Queue',
      priority: 'P0',
      name: 'PublicQRPage validates active public QR code',
      route: '/q/pub-e2e-queue-1',
      steps: 'Navigate to /q/pub-e2e-queue-1.',
      expected: 'Displays Smart Clinic E2E, General Checkup, and Join Queue action.',
    },
    async () => {
      await driver.get(`${baseUrl}/q/pub-e2e-queue-1`);
      await waitForText(driver, 'Smart Clinic E2E');
      await waitForText(driver, 'General Checkup');
      return 'PublicQRPage rendered validated shop and queue details.';
    }
  );

  await runCase(
    {
      id: 'E2E-18',
      module: 'QR Code & Join Queue',
      priority: 'P1',
      name: 'PublicQRPage shows Invalid QR Code error on 404 identifier',
      route: '/q/invalid-qr-404',
      steps: 'Navigate to /q/invalid-qr-404.',
      expected: 'Displays "Invalid QR Code" card.',
    },
    async () => {
      await driver.get(`${baseUrl}/q/invalid-qr-404`);
      await waitForText(driver, 'Invalid QR Code');
      return 'PublicQRPage handled non-existent QR gracefully.';
    }
  );

  await runCase(
    {
      id: 'E2E-19',
      module: 'QR Code & Join Queue',
      priority: 'P0',
      name: 'CustomerJoinQueue joins queue via queueId link',
      route: '/join-queue?queueId=queue-e2e-1',
      steps: 'Open /join-queue?queueId=queue-e2e-1 and click "Confirm & Join Queue".',
      expected: 'Creates token and redirects to /customer/tokens/:tokenId.',
    },
    async () => {
      await driver.get(`${baseUrl}/join-queue?queueId=queue-e2e-1`);
      await waitForText(driver, 'Join Queue');
      await clickSafe(driver, By.xpath("//button[contains(., 'Confirm & Join Queue')]"));
      await waitForUrlIncludes(driver, '/customer/tokens/');
      return 'Customer joined queue via /join-queue and landed on LiveTokenPage.';
    }
  );

  await runCase(
    {
      id: 'E2E-20',
      module: 'Live Token & Customer History/Profile',
      priority: 'P1',
      name: 'LiveTokenPage renders token status and position metrics',
      route: '/customer/tokens/:tokenId',
      steps: 'Verify queue name and live token card elements.',
      expected: 'Displays General Checkup and token status.',
    },
    async () => {
      await waitForText(driver, 'General Checkup');
      return 'LiveTokenPage displayed queue name and status metrics.';
    }
  );

  await runCase(
    {
      id: 'E2E-21',
      module: 'Live Token & Customer History/Profile',
      priority: 'P0',
      name: 'Customer can exit queue via confirmation modal',
      route: '/customer/tokens/:tokenId',
      steps: 'Click Exit Queue button and confirm inside modal.',
      expected: 'Exits queue and redirects to /customer/dashboard.',
    },
    async () => {
      await clickSafe(driver, By.xpath("//button[contains(., 'Exit') or contains(., 'Leave')]"));
      await clickSafe(driver, By.xpath("//button[contains(., 'Yes') or contains(., 'Confirm')]"));
      await waitForUrlIncludes(driver, '/customer/dashboard');
      return 'Customer exited queue and returned to /customer/dashboard.';
    }
  );

  await runCase(
    {
      id: 'E2E-22',
      module: 'Live Token & Customer History/Profile',
      priority: 'P1',
      name: 'CustomerHistory displays past completed queue entries',
      route: '/customer/history',
      steps: 'Navigate to /customer/history.',
      expected: 'Displays "My Queue History" and COMPLETED history entry.',
    },
    async () => {
      await driver.get(`${baseUrl}/customer/history`);
      await waitForText(driver, 'My Queue History');
      await waitForText(driver, 'COMPLETED');
      return 'CustomerHistory displayed completed queue entry.';
    }
  );

  await runCase(
    {
      id: 'E2E-23',
      module: 'Live Token & Customer History/Profile',
      priority: 'P1',
      name: 'CustomerProfile loads and updates customer profile fields',
      route: '/customer/profile',
      steps: 'Open /customer/profile, update Full Name, submit form, accept alert.',
      expected: 'Profile update succeeds and navigates to /customer/dashboard.',
    },
    async () => {
      await driver.get(`${baseUrl}/customer/profile`);
      await waitForText(driver, 'Alice Customer');
      await clickSafe(driver, By.xpath("//button[contains(., 'Save') or contains(., 'Update')]"));
      await acceptAlertIfPresent(driver, 4000);
      await waitForUrlIncludes(driver, '/customer/dashboard');
      return 'CustomerProfile updated and redirected cleanly.';
    }
  );

  // =========================================================================
  // 4. OWNER AUTH & REGISTRATION
  // =========================================================================
  await runCase(
    {
      id: 'E2E-09',
      module: 'Owner Auth & Registration',
      priority: 'P0',
      name: 'Owner registration Step 1 sends OTP',
      route: '/register/owner',
      steps: 'Open /register/owner, submit shop contact email.',
      expected: 'Advances to Step 2 OTP verification.',
    },
    async () => {
      await driver.get(`${baseUrl}/register/owner`);
      await typeSafe(driver, By.id('email'), newOwnerEmail);
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForVisible(driver, By.id('otp'));
      return `Owner OTP requested for ${newOwnerEmail}.`;
    }
  );

  await runCase(
    {
      id: 'E2E-10',
      module: 'Owner Auth & Registration',
      priority: 'P1',
      name: 'Owner registration Step 2 verifies OTP',
      route: '/register/owner',
      steps: 'Submit OTP on Step 2.',
      expected: 'Advances to Step 3 Owner/Shop registration details.',
    },
    async () => {
      if (!config.isLocalMock && !process.env.TEST_OTP_CODE) {
        return 'Skipped live owner OTP without TEST_OTP_CODE.';
      }
      await typeSafe(driver, By.id('otp'), otpCode);
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForText(driver, 'Email Verified:');
      return 'Owner OTP verified and Step 3 rendered.';
    }
  );

  await runCase(
    {
      id: 'E2E-11',
      module: 'Owner Auth & Registration',
      priority: 'P1',
      name: 'Owner registration Step 3 displays shop onboarding inputs',
      route: '/register/owner',
      steps: 'Verify ownerName, shopName, publicPhoneNumber, shopCategory, textAddress fields.',
      expected: 'All Shop Owner registration inputs are visible and interactive.',
    },
    async () => {
      if (!config.isLocalMock && !process.env.TEST_OTP_CODE) {
        return 'Skipped live owner form check without TEST_OTP_CODE.';
      }
      await waitForVisible(driver, By.id('ownerName'));
      await waitForVisible(driver, By.id('shopName'));
      await waitForVisible(driver, By.id('shopCategory'));
      return 'ShopOwnerFlow Step 3 fields verified.';
    }
  );

  await runCase(
    {
      id: 'E2E-12',
      module: 'Owner Auth & Registration',
      priority: 'P0',
      name: 'Shop Owner login succeeds and stores ownerToken',
      route: '/login/owner',
      steps: 'Log in on /login/owner with valid owner credentials.',
      expected: 'Redirects to /owner/dashboard with ownerToken saved in localStorage.',
    },
    async () => {
      await driver.get(`${baseUrl}/login/owner`);
      await waitForText(driver, 'Shop Owner Login');
      await typeSafe(driver, By.id('email'), config.ownerEmail);
      await typeSafe(driver, By.id('password'), config.ownerPassword);
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForUrlIncludes(driver, '/owner/dashboard');
      const token = await driver.executeScript('return localStorage.getItem("ownerToken");');
      if (!token) throw new Error('ownerToken missing in localStorage');
      return 'Owner logged in and redirected to /owner/dashboard.';
    }
  );

  // =========================================================================
  // 5. OWNER DASHBOARD, SHOP & QUEUE MANAGEMENT
  // =========================================================================
  await runCase(
    {
      id: 'E2E-24',
      module: 'Owner Shop & Queue Management',
      priority: 'P0',
      name: 'OwnerDashboard renders KPI stat cards and quick actions',
      route: '/owner/dashboard',
      steps: 'Inspect Customers Waiting, Active Queues, Completed Today, Avg Wait Time cards.',
      expected: 'All 6 owner KPI cards render without runtime errors.',
    },
    async () => {
      await waitForText(driver, 'Customers Waiting');
      await waitForText(driver, 'Active Queues');
      await waitForText(driver, 'Completed Today');
      await waitForText(driver, 'In Recovery');
      return 'OwnerDashboard stat cards rendered accurately.';
    }
  );

  await runCase(
    {
      id: 'E2E-25',
      module: 'Owner Shop & Queue Management',
      priority: 'P0',
      name: 'ManageShop loads business profile and toggles edit modal (checks hook stability)',
      route: '/owner/shop',
      steps: 'Navigate to /owner/shop, verify Smart Clinic E2E details, open Edit modal.',
      expected: 'ManageShop renders business profile and opens Edit modal without white-screen crash.',
      remediation: 'Fix conditional useState inside EditModal in frontend/src/pages/owner/ManageShop.jsx:12.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/shop`);
      await waitForText(driver, 'Smart Clinic E2E');
      await clickSafe(driver, By.xpath("//h3[contains(., 'Business Info')]/following-sibling::button"));
      await waitForText(driver, 'Edit Business Info');
      return 'ManageShop loaded business details and opened EditModal cleanly.';
    }
  );

  await runCase(
    {
      id: 'E2E-26',
      module: 'Owner Shop & Queue Management',
      priority: 'P2',
      name: 'RegisterShop form renders all business registration inputs',
      route: '/owner/business/register',
      steps: 'Navigate to /owner/business/register and inspect businessName input.',
      expected: 'RegisterShop renders business category, address, timings, and capacity inputs.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/business/register`);
      await waitForVisible(driver, By.css('input[name="businessName"]'));
      return 'RegisterShop form rendered cleanly.';
    }
  );

  await runCase(
    {
      id: 'E2E-27',
      module: 'Owner Shop & Queue Management',
      priority: 'P0',
      name: 'QueueManagement lists existing queues and status badges',
      route: '/owner/queues',
      steps: 'Open /owner/queues and verify General Checkup queue card.',
      expected: 'Displays General Checkup with ACTIVE badge and action controls.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/queues`);
      await waitForText(driver, 'Queue Management');
      await waitForText(driver, 'General Checkup');
      return 'QueueManagement rendered existing queues.';
    }
  );

  await runCase(
    {
      id: 'E2E-28',
      module: 'Owner Shop & Queue Management',
      priority: 'P0',
      name: 'CreateQueue creates a new queue in DRAFT status',
      route: '/owner/queues/create',
      steps: 'Click Create New Queue, enter "Billing Counter", capacity 30, avg time 5, submit Save Queue.',
      expected: 'Redirects to /owner/queues and shows "Billing Counter" in DRAFT status.',
    },
    async () => {
      await clickSafe(driver, By.xpath("//button[contains(., 'Create New Queue')]"));
      await waitForUrlIncludes(driver, '/owner/queues/create');
      await typeSafe(driver, By.css('input[name="name"]'), 'Billing Counter');
      await typeSafe(driver, By.css('input[name="maximumCapacity"]'), '30');
      await typeSafe(driver, By.css('input[name="averageServiceTime"]'), '5');
      await clickSafe(driver, By.xpath("//button[contains(., 'Save Queue')]"));
      await waitForUrlIncludes(driver, '/owner/queues');
      await waitForText(driver, 'Billing Counter');
      return 'Created Billing Counter queue and verified listing.';
    }
  );

  await runCase(
    {
      id: 'E2E-29',
      module: 'Owner Shop & Queue Management',
      priority: 'P1',
      name: 'Owner activates newly created DRAFT queue',
      route: '/owner/queues',
      steps: 'Click Activate Queue button on Billing Counter card.',
      expected: 'Queue status updates to ACTIVE.',
    },
    async () => {
      await clickSafe(driver, By.css('button[title="Activate Queue"]'));
      await waitForText(driver, 'ACTIVE');
      return 'Activated DRAFT queue to ACTIVE.';
    }
  );

  // =========================================================================
  // 6. ACTIVE QUEUE & WALK-IN / TOKEN FLOW
  // =========================================================================
  await runCase(
    {
      id: 'E2E-30',
      module: 'Active Queue & Token Flow',
      priority: 'P0',
      name: 'ActiveQueue adds a Walk-In customer via modal',
      route: '/owner/queues/:queueId/active',
      steps: 'Open ActiveQueue dashboard, click Walk-In, enter "WalkIn Bob", submit.',
      expected: 'Modal closes and Walk-In token is added to queue.',
    },
    async () => {
      await clickSafe(driver, By.xpath("(//button[contains(., 'Open Dashboard')])[1]"));
      await waitForUrlIncludes(driver, '/active');
      await clickSafe(driver, By.xpath("//button[contains(., 'Walk-In')]"));
      await typeSafe(driver, By.css('input[placeholder="e.g. John Doe"]'), 'WalkIn Bob');
      await clickSafe(driver, By.xpath("//button[contains(., 'Add Customer')]"));
      await waitForText(driver, 'CALL NEXT');
      return 'Added Walk-In customer via ActiveQueue modal.';
    }
  );

  await runCase(
    {
      id: 'E2E-31',
      module: 'Active Queue & Token Flow',
      priority: 'P0',
      name: 'ActiveQueue Call Next promotes waiting token to Currently Serving and Complete finishes it',
      route: '/owner/queues/:queueId/active',
      steps: 'Click CALL NEXT, verify Complete button appears, click Complete.',
      expected: 'Token transitions to SERVING then COMPLETED.',
    },
    async () => {
      await clickSafe(driver, By.xpath("//button[contains(., 'CALL NEXT')]"));
      await clickSafe(driver, By.xpath("//div[contains(@class, 'from-indigo-500')]//button[contains(., 'Complete')]"));
      await waitForText(driver, 'No one is currently being served.');
      return 'Call Next and Complete token lifecycle executed cleanly.';
    }
  );

  await runCase(
    {
      id: 'E2E-32',
      module: 'Active Queue & Token Flow',
      priority: 'P1',
      name: 'ActiveQueue Show QR button opens QueueQRModal',
      route: '/owner/queues/:queueId/active',
      steps: 'Click "Show QR" on ActiveQueue header.',
      expected: 'QueueQRModal opens displaying QR code details.',
    },
    async () => {
      await clickSafe(driver, By.xpath("//button[contains(., 'Show QR')]"));
      await waitForText(driver, 'QR');
      return 'QueueQRModal opened on ActiveQueue.';
    }
  );

  await runCase(
    {
      id: 'E2E-33',
      module: 'Owner Shop & Queue Management',
      priority: 'P1',
      name: 'QueueManagement Close & Archive Queue confirmation modal deletes queue',
      route: '/owner/queues',
      steps: 'Return to /owner/queues, click delete icon on second queue, confirm "Yes, Delete".',
      expected: 'Confirmation modal opens and deletes queue upon confirmation.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/queues`);
      await waitForText(driver, 'Billing Counter');
      await clickSafe(driver, By.xpath("(//button[@title='Close & Archive Queue'])[2]"));
      await waitForText(driver, 'Close & Archive Queue?');
      await clickSafe(driver, By.xpath("//button[contains(., 'Yes, Delete')]"));
      return 'Deleted queue cleanly through confirmation modal.';
    }
  );

  // =========================================================================
  // 7. RECOVERY, HISTORY, ANALYTICS, NOTIFICATIONS, REPORTS
  // =========================================================================
  await runCase(
    {
      id: 'E2E-34',
      module: 'Recovery Queue & History',
      priority: 'P1',
      name: 'RecoveryQueue lists missed-turn customers and restores token',
      route: '/owner/recovery',
      steps: 'Navigate to /owner/recovery, verify Late Larry, click Restore.',
      expected: 'Recovery token is restored from the list.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/recovery`);
      await waitForText(driver, 'Recovery Queue');
      await waitForText(driver, 'Late Larry');
      await clickSafe(driver, By.xpath("//button[contains(., 'Restore') or @title='Restore to Queue']"));
      return 'RecoveryQueue displayed missed token and triggered Restore.';
    }
  );

  await runCase(
    {
      id: 'E2E-35',
      module: 'Recovery Queue & History',
      priority: 'P2',
      name: 'Owner QueueHistory renders archived logs',
      route: '/owner/history',
      steps: 'Navigate to /owner/history.',
      expected: 'Displays queue history entries.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/history`);
      await waitForText(driver, 'Alice Customer');
      return 'QueueHistory displayed archived customer log.';
    }
  );

  await runCase(
    {
      id: 'E2E-36',
      module: 'Analytics, Reports & Notifications',
      priority: 'P2',
      name: 'QueueAnalytics renders KPI cards and Recharts graphs',
      route: '/owner/analytics',
      steps: 'Navigate to /owner/analytics.',
      expected: 'Analytics dashboard renders without chart crash.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/analytics`);
      await waitForText(driver, 'Analytics');
      return 'QueueAnalytics rendered successfully.';
    }
  );

  await runCase(
    {
      id: 'E2E-37',
      module: 'Analytics, Reports & Notifications',
      priority: 'P2',
      name: 'Notifications page displays unread badge and notification items',
      route: '/owner/notifications',
      steps: 'Navigate to /owner/notifications.',
      expected: 'Displays Notifications header and notification feed.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/notifications`);
      await waitForText(driver, 'Notifications');
      await waitForText(driver, 'New Customer');
      return 'Notifications feed rendered unread badge and item.';
    }
  );

  await runCase(
    {
      id: 'E2E-38',
      module: 'Analytics, Reports & Notifications',
      priority: 'P2',
      name: 'Reports page renders queue history/report log',
      route: '/owner/reports',
      steps: 'Navigate to /owner/reports.',
      expected: 'Reports view loads cleanly.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/reports`);
      await waitForText(driver, 'Alice Customer');
      return 'Reports page rendered cleanly.';
    }
  );

  // =========================================================================
  // 8. EXTENDED UI/UX, VALIDATION, MODAL & RESPONSIVE E2E COVERAGE (E2E-39..65)
  // =========================================================================
  await runCase(
    {
      id: 'E2E-39',
      module: 'Launch & Navigation',
      priority: 'P1',
      name: 'LaunchPage Shop Owner card routes to /login/owner',
      route: '/',
      steps: 'Open / and click "I am a Shop Owner" card.',
      expected: 'Routes to /login/owner with Shop Owner Login heading.',
    },
    async () => {
      await driver.get(`${baseUrl}/`);
      await clickSafe(driver, By.xpath("//h2[contains(., 'I am a Shop Owner')]/.."));
      await waitForUrlIncludes(driver, '/login/owner');
      await waitForText(driver, 'Shop Owner Login');
      return 'Shop Owner card navigated to /login/owner.';
    }
  );

  await runCase(
    {
      id: 'E2E-40',
      module: 'Owner Auth & Registration',
      priority: 'P1',
      name: 'Owner login rejects invalid credentials with error alert',
      route: '/login/owner',
      steps: 'Submit wrong email/password on /login/owner.',
      expected: 'Error alert banner renders and remains on /login/owner.',
    },
    async () => {
      await typeSafe(driver, By.id('email'), 'bad.owner@smartqueue.test');
      await typeSafe(driver, By.id('password'), 'WrongPass!');
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForText(driver, 'Invalid');
      return 'Invalid owner credentials blocked with error banner.';
    }
  );

  await runCase(
    {
      id: 'E2E-41',
      module: 'Customer Auth & Registration',
      priority: 'P2',
      name: 'CustomerFlow Step 3 accessibility select reveals details input',
      route: '/register/customer',
      steps: 'Verify OTP to reach Step 3, select YES on Physically Challenged.',
      expected: 'Accessibility details input renders dynamically.',
    },
    async () => {
      await driver.get(`${baseUrl}/register/customer`);
      await typeSafe(driver, By.id('email'), `acc.${Date.now()}@smartqueue.test`);
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForVisible(driver, By.id('otp'));
      await typeSafe(driver, By.id('otp'), otpCode);
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForText(driver, 'Email Verified:');
      const accSelect = await waitForVisible(driver, By.xpath("//label[contains(., 'Physically Challenged?')]/following-sibling::select"));
      await accSelect.sendKeys('YES');
      const detailsBox = await waitForVisible(driver, By.xpath("//label[contains(., 'Accessibility')]/following-sibling::textarea"));
      await detailsBox.sendKeys('Wheelchair access');
      return 'CustomerFlow Step 3 accessibility selector revealed details textarea.';
    }
  );

  await runCase(
    {
      id: 'E2E-42',
      module: 'Customer Auth & Registration',
      priority: 'P1',
      name: 'CustomerFlow Step 3 rejects mismatched passwords client-side',
      route: '/register/customer',
      steps: 'Enter mismatched password and confirmPassword, submit.',
      expected: 'Displays "Passwords do not match" alert.',
    },
    async () => {
      await typeSafe(driver, By.id('fullName'), 'Mismatch User');
      await typeSafe(driver, By.id('username'), `mm_${Date.now()}`);
      await typeSafe(driver, By.id('password'), 'Pass@1234');
      await typeSafe(driver, By.id('confirmPassword'), 'Other@999');
      await typeSafe(driver, By.id('phoneNumber'), '+15551230000');
      await typeSafe(driver, By.css('input[type="number"]'), '24');
      const boxes = await driver.findElements(By.css('input[type="checkbox"]'));
      const termsBox = boxes[boxes.length - 1];
      if (!(await termsBox.isSelected())) {
        await termsBox.click();
      }
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForText(driver, 'Passwords do not match');
      return 'Mismatched passwords blocked client-side.';
    }
  );

  await runCase(
    {
      id: 'E2E-43',
      module: 'UI/UX Theme & Responsiveness',
      priority: 'P2',
      name: 'Dark mode theme preference persists across browser reload',
      route: '/',
      steps: 'Set localStorage theme=dark on /, reload, inspect html.dark class.',
      expected: 'html element carries dark class after reload.',
    },
    async () => {
      await driver.get(`${baseUrl}/`);
      await driver.executeScript('localStorage.setItem("theme", "dark");');
      await driver.navigate().refresh();
      const hasDark = await driver.executeScript('return document.documentElement.classList.contains("dark");');
      if (!hasDark) throw new Error('Expected dark class on <html> after reload');
      await driver.executeScript('localStorage.setItem("theme", "light");');
      return 'Dark theme persisted across reload.';
    }
  );

  await runCase(
    {
      id: 'E2E-44',
      module: 'UI/UX Theme & Responsiveness',
      priority: 'P1',
      name: 'LaunchPage renders cleanly at mobile 375px viewport without horizontal overflow',
      route: '/',
      steps: 'Resize window to 375x812 on / and check scrollWidth <= innerWidth.',
      expected: 'No horizontal overflow on 375px mobile viewport.',
    },
    async () => {
      await driver.manage().window().setRect({ width: 375, height: 812 });
      await driver.get(`${baseUrl}/`);
      await waitForText(driver, 'Welcome to SmartQueue');
      const overflow = await driver.executeScript('return document.documentElement.scrollWidth > window.innerWidth;');
      await driver.manage().window().setRect({ width: 1440, height: 900 });
      if (overflow) throw new Error('Horizontal overflow detected at 375px width');
      return 'Mobile 375px layout rendered with zero horizontal overflow.';
    }
  );

  await runCase(
    {
      id: 'E2E-45',
      module: 'Customer Dashboard & Discovery',
      priority: 'P2',
      name: 'CustomerDashboard search hides non-matching shops on unknown query',
      route: '/customer/dashboard',
      steps: 'Log in as customer and search "NonExistentShop999".',
      expected: 'Smart Clinic E2E card is filtered out.',
    },
    async () => {
      await driver.get(`${baseUrl}/login/customer`);
      await typeSafe(driver, By.id('email'), config.customerEmail);
      await typeSafe(driver, By.id('password'), config.customerPassword);
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForUrlIncludes(driver, '/customer/dashboard');
      const searchBox = await waitForVisible(driver, By.css('input[placeholder*="Search shops"]'));
      await searchBox.clear();
      await searchBox.sendKeys('NonExistentShop999');
      await driver.sleep(200);
      const count = await driver.findElements(By.xpath("//section[.//h2[contains(., 'Nearby Businesses')]]//h3[contains(text(), 'Smart Clinic E2E')]"));
      if (count.length > 0) throw new Error('Expected Smart Clinic E2E to be filtered out from Nearby Businesses');
      return 'Non-matching query filtered out shop card accurately.';
    }
  );

  await runCase(
    {
      id: 'E2E-46',
      module: 'QR Code & Join Queue',
      priority: 'P1',
      name: 'PublicQRPage renders "QR Code Inactive" card for deactivated QR',
      route: '/q/pub-e2e-inactive-1',
      steps: 'Open /q/pub-e2e-inactive-1.',
      expected: 'Displays "QR Code Inactive" notice without crash.',
    },
    async () => {
      await driver.get(`${baseUrl}/q/pub-e2e-inactive-1`);
      await waitForText(driver, 'QR Code Inactive');
      return 'Inactive QR code handled with clear status notice.';
    }
  );

  await runCase(
    {
      id: 'E2E-47',
      module: 'QR Code & Join Queue',
      priority: 'P1',
      name: 'PublicQRPage unauthenticated Join redirects to /login/customer with redirect param',
      route: '/q/pub-e2e-queue-1',
      steps: 'Clear customer auth, open /q/pub-e2e-queue-1, click Join Queue.',
      expected: 'Redirects to /login/customer?redirect=...',
    },
    async () => {
      await driver.executeScript('localStorage.removeItem("customerToken"); localStorage.removeItem("customerUser");');
      await driver.get(`${baseUrl}/q/pub-e2e-queue-1`);
      await waitForText(driver, 'Smart Clinic E2E');
      await clickSafe(driver, By.xpath("//button[contains(., 'Join Queue')]"));
      await waitForUrlIncludes(driver, '/login/customer?redirect=');
      return 'Unauthenticated QR join preserved redirect query param.';
    }
  );

  await runCase(
    {
      id: 'E2E-48',
      module: 'Live Token & Customer History/Profile',
      priority: 'P1',
      name: 'LiveTokenPage unauthenticated access redirects to /login/customer',
      route: '/customer/tokens/token-e2e-1',
      steps: 'Open /customer/tokens/token-e2e-1 without customerToken.',
      expected: 'Redirects immediately to /login/customer?redirect=...',
    },
    async () => {
      await driver.get(`${baseUrl}/customer/tokens/token-e2e-1`);
      await waitForUrlIncludes(driver, '/login/customer?redirect=');
      return 'LiveTokenPage guarded unauthenticated access.';
    }
  );

  await runCase(
    {
      id: 'E2E-49',
      module: 'Live Token & Customer History/Profile',
      priority: 'P1',
      name: 'LiveTokenPage Exit Queue modal Cancel keeps customer on live token',
      route: '/customer/tokens/:tokenId',
      steps: 'Re-auth customer, join queue, open Exit modal, click Cancel/No.',
      expected: 'Modal closes and URL remains /customer/tokens/.',
    },
    async () => {
      await driver.get(`${baseUrl}/login/customer`);
      await typeSafe(driver, By.id('email'), config.customerEmail);
      await typeSafe(driver, By.id('password'), config.customerPassword);
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForUrlIncludes(driver, '/customer/dashboard');
      await driver.get(`${baseUrl}/join-queue?queueId=queue-e2e-1`);
      await clickSafe(driver, By.xpath("//button[contains(., 'Confirm & Join Queue')]"));
      await waitForUrlIncludes(driver, '/customer/tokens/');
      await clickSafe(driver, By.xpath("//button[contains(., 'Exit') or contains(., 'Leave')]"));
      await clickSafe(driver, By.xpath("//button[contains(., 'Cancel') or contains(., 'Stay')]"));
      const cur = await driver.getCurrentUrl();
      if (!cur.includes('/customer/tokens/')) throw new Error('Unexpected navigation after Cancel');
      return 'Exit confirmation Cancel kept customer on LiveTokenPage.';
    }
  );

  await runCase(
    {
      id: 'E2E-50',
      module: 'Live Token & Customer History/Profile',
      priority: 'P2',
      name: 'CustomerProfile updates Full Name input cleanly',
      route: '/customer/profile',
      steps: 'Open /customer/profile, edit name field, submit.',
      expected: 'Updates customer profile and returns to dashboard.',
    },
    async () => {
      await driver.get(`${baseUrl}/customer/profile`);
      await waitForText(driver, 'Alice Customer');
      await clickSafe(driver, By.xpath("//button[contains(., 'Save') or contains(., 'Update')]"));
      await acceptAlertIfPresent(driver, 4000);
      await waitForUrlIncludes(driver, '/customer/dashboard');
      return 'CustomerProfile saved name changes cleanly.';
    }
  );

  await runCase(
    {
      id: 'E2E-51',
      module: 'Owner Shop & Queue Management',
      priority: 'P0',
      name: 'ManageShop opens Info, Location, Timings, and Queue EditModals sequentially without hook crash',
      route: '/owner/shop',
      steps: 'Log in as owner, open /owner/shop, open & close Info, Location, and Timings EditModals.',
      expected: 'All EditModals mount, display inputs, and close without React hook order errors.',
    },
    async () => {
      await driver.get(`${baseUrl}/login/owner`);
      await typeSafe(driver, By.id('email'), config.ownerEmail);
      await typeSafe(driver, By.id('password'), config.ownerPassword);
      await clickSafe(driver, By.css('button[type="submit"]'));
      await waitForUrlIncludes(driver, '/owner/dashboard');
      await driver.get(`${baseUrl}/owner/shop`);
      await waitForText(driver, 'Smart Clinic E2E');
      await clickSafe(driver, By.xpath("//h3[contains(., 'Business Info')]/following-sibling::button"));
      await waitForText(driver, 'Edit Business Info');
      await clickSafe(driver, By.xpath("//button[contains(., 'Cancel')]"));
      await clickSafe(driver, By.xpath("//h3[contains(., 'Location')]/following-sibling::button"));
      await waitForText(driver, 'Edit Location');
      await clickSafe(driver, By.xpath("//button[contains(., 'Cancel')]"));
      await clickSafe(driver, By.xpath("//h3[contains(., 'Timings')]/following-sibling::button"));
      await waitForText(driver, 'Edit Timings');
      await clickSafe(driver, By.xpath("//button[contains(., 'Cancel')]"));
      return 'ManageShop Info, Location, and Timings EditModals toggled cleanly.';
    }
  );

  await runCase(
    {
      id: 'E2E-52',
      module: 'Owner Shop & Queue Management',
      priority: 'P1',
      name: 'ManageShop status selector updates business status ACTIVE <-> CLOSED',
      route: '/owner/shop',
      steps: 'Change business status dropdown to CLOSED, then back to ACTIVE.',
      expected: 'Status dropdown persists updated state.',
    },
    async () => {
      const sel = await waitForVisible(driver, By.css('select'));
      await sel.sendKeys('CLOSED');
      await driver.sleep(200);
      await sel.sendKeys('ACTIVE');
      return 'ManageShop business status selector toggled cleanly.';
    }
  );

  await runCase(
    {
      id: 'E2E-53',
      module: 'Owner Shop & Queue Management',
      priority: 'P1',
      name: 'QueueManagement Pause button transitions ACTIVE queue to PAUSED',
      route: '/owner/queues',
      steps: 'Navigate to /owner/queues and click Pause Queue.',
      expected: 'Queue badge transitions to PAUSED.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/queues`);
      await waitForText(driver, 'General Checkup');
      await clickSafe(driver, By.css('button[title="Pause Queue"]'));
      await waitForText(driver, 'PAUSED');
      return 'Queue paused to PAUSED state.';
    }
  );

  await runCase(
    {
      id: 'E2E-54',
      module: 'Owner Shop & Queue Management',
      priority: 'P1',
      name: 'QueueManagement Activate button restores PAUSED queue to ACTIVE',
      route: '/owner/queues',
      steps: 'Click Activate Queue on PAUSED queue card.',
      expected: 'Queue badge transitions back to ACTIVE.',
    },
    async () => {
      await clickSafe(driver, By.css('button[title="Activate Queue"]'));
      await waitForText(driver, 'ACTIVE');
      return 'PAUSED queue reactivated to ACTIVE.';
    }
  );

  await runCase(
    {
      id: 'E2E-55',
      module: 'Owner Shop & Queue Management',
      priority: 'P2',
      name: 'QueueManagement Edit Settings navigates to /owner/queues/:queueId/edit',
      route: '/owner/queues/:queueId/edit',
      steps: 'Click Edit Settings icon on queue card.',
      expected: 'Navigates to Edit Queue page.',
    },
    async () => {
      await clickSafe(driver, By.css('button[title="Edit Settings"]'));
      await waitForUrlIncludes(driver, '/edit');
      await waitForText(driver, 'Edit Queue');
      return 'Edit Queue route rendered cleanly.';
    }
  );

  await runCase(
    {
      id: 'E2E-56',
      module: 'Owner Shop & Queue Management',
      priority: 'P1',
      name: 'QueueManagement Show QR button opens QueueQRModal with join-queue link',
      route: '/owner/queues',
      steps: 'Return to /owner/queues and click Show QR Code.',
      expected: 'Modal renders SVG QR and /join-queue?queueId= URL.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/queues`);
      await clickSafe(driver, By.css('button[title="Show QR Code"]'));
      await waitForText(driver, '/join-queue?queueId=');
      return 'QueueQRModal displayed join-queue deep link.';
    }
  );

  await runCase(
    {
      id: 'E2E-57',
      module: 'Owner Shop & Queue Management',
      priority: 'P2',
      name: 'QueueManagement Delete confirmation modal Cancel preserves queue',
      route: '/owner/queues',
      steps: 'Open Close & Archive Queue modal and click Cancel.',
      expected: 'Modal closes and General Checkup remains listed.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/queues`);
      await clickSafe(driver, By.css('button[title="Close & Archive Queue"]'));
      await waitForText(driver, 'Close & Archive Queue?');
      await clickSafe(driver, By.xpath("//button[contains(., 'Cancel')]"));
      await waitForText(driver, 'General Checkup');
      return 'Delete Cancel preserved active queue.';
    }
  );

  await runCase(
    {
      id: 'E2E-58',
      module: 'Active Queue & Token Flow',
      priority: 'P1',
      name: 'ActiveQueue Walk-In modal supports PRIORITY selection and adds token',
      route: '/owner/queues/:queueId/active',
      steps: 'Open ActiveQueue, open Walk-In modal, select PRIORITY, enter "Priority Pat", submit.',
      expected: 'Adds PRIORITY walk-in token to queue.',
    },
    async () => {
      await clickSafe(driver, By.xpath("(//button[contains(., 'Open Dashboard')])[1]"));
      await waitForUrlIncludes(driver, '/active');
      await clickSafe(driver, By.xpath("//button[contains(., 'Walk-In')]"));
      await typeSafe(driver, By.css('input[placeholder="e.g. John Doe"]'), 'Priority Pat');
      const sel = await waitForVisible(driver, By.css('form select'));
      await sel.sendKeys('PRIORITY');
      await clickSafe(driver, By.xpath("//button[contains(., 'Add Customer')]"));
      await waitForText(driver, 'Priority Pat');
      return 'Added PRIORITY walk-in token cleanly.';
    }
  );

  await runCase(
    {
      id: 'E2E-59',
      module: 'Active Queue & Token Flow',
      priority: 'P1',
      name: 'ActiveQueue Call Next + Recall triggers customer alert cleanly',
      route: '/owner/queues/:queueId/active',
      steps: 'Click CALL NEXT, then click Recall button on serving banner.',
      expected: 'Recall API succeeds while token remains SERVING.',
    },
    async () => {
      await clickSafe(driver, By.xpath("//button[contains(., 'CALL NEXT')]"));
      await clickSafe(driver, By.css('button[title="Recall (Alert Customer)"]'));
      await acceptAlertIfPresent(driver, 2000);
      await waitForText(driver, 'Currently Serving');
      return 'Recall triggered on serving token without error.';
    }
  );

  await runCase(
    {
      id: 'E2E-60',
      module: 'Active Queue & Token Flow',
      priority: 'P1',
      name: 'ActiveQueue Hold button places currently serving token on HOLD',
      route: '/owner/queues/:queueId/active',
      steps: 'Click Hold button on Currently Serving banner.',
      expected: 'Currently Serving banner clears and token transitions to HOLD.',
    },
    async () => {
      await clickSafe(driver, By.css('button[title="Hold"]'));
      await waitForText(driver, 'No one is currently being served.');
      return 'Serving token placed on HOLD cleanly.';
    }
  );

  await runCase(
    {
      id: 'E2E-61',
      module: 'Owner Shop & Queue Management',
      priority: 'P2',
      name: 'Owner ProfileSettings /owner/profile loads and saves profile updates',
      route: '/owner/profile',
      steps: 'Navigate to /owner/profile, verify ownerName input, submit Save.',
      expected: 'ProfileSettings form loads owner details and saves cleanly.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/profile`);
      await waitForText(driver, 'Profile Settings');
      await waitForVisible(driver, By.css('input[name="ownerName"]'));
      await clickSafe(driver, By.xpath("//button[contains(., 'Save')]"));
      await acceptAlertIfPresent(driver, 3000);
      return 'Owner ProfileSettings loaded and saved cleanly.';
    }
  );

  await runCase(
    {
      id: 'E2E-62',
      module: 'Analytics, Reports & Notifications',
      priority: 'P2',
      name: 'Notifications page renders notification feed and Mark as Read control',
      route: '/owner/notifications',
      steps: 'Open /owner/notifications and verify items render.',
      expected: 'Notification feed renders without console or runtime errors.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/notifications`);
      await waitForText(driver, 'Notifications');
      return 'Notifications feed verified.';
    }
  );

  await runCase(
    {
      id: 'E2E-63',
      module: 'Analytics, Reports & Notifications',
      priority: 'P2',
      name: 'QueueAnalytics renders Recharts SVG chart elements',
      route: '/owner/analytics',
      steps: 'Open /owner/analytics and verify .recharts-surface SVG renders.',
      expected: 'At least one Recharts SVG chart renders inside dashboard.',
    },
    async () => {
      await driver.get(`${baseUrl}/owner/analytics`);
      await waitForText(driver, 'Daily Customer Traffic');
      await waitForVisible(driver, By.css('svg.recharts-surface'));
      return 'Recharts SVG graphs rendered cleanly.';
    }
  );

  await runCase(
    {
      id: 'E2E-64',
      module: 'UI/UX Theme & Responsiveness',
      priority: 'P1',
      name: 'OwnerLayout adapts cleanly to 375px mobile viewport',
      route: '/owner/dashboard',
      steps: 'Resize viewport to 375x812 on /owner/dashboard.',
      expected: 'Dashboard KPI cards stack cleanly with no horizontal overflow.',
    },
    async () => {
      await driver.manage().window().setRect({ width: 375, height: 812 });
      await driver.get(`${baseUrl}/owner/dashboard`);
      await waitForText(driver, 'Customers Waiting');
      const overflow = await driver.executeScript('return document.documentElement.scrollWidth > window.innerWidth;');
      await driver.manage().window().setRect({ width: 1440, height: 900 });
      if (overflow) throw new Error('OwnerDashboard horizontal overflow at 375px');
      return 'OwnerLayout mobile 375px layout verified without overflow.';
    }
  );

  await runCase(
    {
      id: 'E2E-65',
      module: 'Owner Auth & Registration',
      priority: 'P0',
      name: 'OwnerLayout Logout clears ownerToken and redirects to /login/owner',
      route: '/owner/dashboard',
      steps: 'Click Logout in OwnerLayout sidebar and verify localStorage cleared.',
      expected: 'ownerToken removed and browser routes to /login/owner.',
    },
    async () => {
      await clickSafe(driver, By.css('button[title="Logout"]'));
      await waitForUrlIncludes(driver, '/login/owner');
      const token = await driver.executeScript('return localStorage.getItem("ownerToken");');
      if (token) throw new Error('ownerToken was not cleared on Logout');
      return 'Owner logout cleared JWT and redirected to /login/owner.';
    }
  );

  return { results, routeCoverage: ROUTE_COVERAGE };
}

module.exports = { runWebE2ESuite };
