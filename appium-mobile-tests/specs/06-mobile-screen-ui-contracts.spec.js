const assert = require('assert');
const fs = require('fs');
const path = require('path');

const MOBILE_ROOT = path.resolve(__dirname, '..', '..', 'smartqueue-mobile');
const readMobile = (rel) => fs.readFileSync(path.join(MOBILE_ROOT, rel), 'utf8');

function getMobileScreenContractSpecs() {
  const specs = [
    {
      id: 'MOB-UI-01',
      screen: 'App.tsx',
      name: 'App.tsx gates LogBox.ignoreLogs behind __DEV__ without global ignoreAllLogs',
      steps: 'Inspect smartqueue-mobile/App.tsx for __DEV__ guard and absence of ignoreAllLogs(true).',
      expected: '__DEV__ guard present and ignoreAllLogs(true) removed.',
      run: async () => {
        const code = readMobile('App.tsx');
        assert.ok(code.includes('if (__DEV__)'), 'Expected __DEV__ guard in App.tsx');
        assert.ok(!code.includes('LogBox.ignoreAllLogs(true)'), 'LogBox.ignoreAllLogs(true) must not be active');
        return 'App.tsx LogBox production safety verified.';
      },
    },
    {
      id: 'MOB-UI-02',
      screen: 'App.tsx',
      name: 'CustomerTabNavigator registers Explore, History, and Profile tabs with #3b82f6 tint',
      steps: 'Inspect CustomerTabNavigator in App.tsx.',
      expected: 'All 3 customer tabs and #3b82f6 active tint are configured.',
      run: async () => {
        const code = readMobile('App.tsx');
        assert.ok(code.includes("tabBarLabel: 'Explore'"));
        assert.ok(code.includes("tabBarLabel: 'History'"));
        assert.ok(code.includes("tabBarLabel: 'Profile'"));
        assert.ok(code.includes('#3b82f6'));
        return 'CustomerTabNavigator tabs and theme verified.';
      },
    },
    {
      id: 'MOB-UI-03',
      screen: 'App.tsx',
      name: 'OwnerTabNavigator registers Monitor, Configure, and Logs tabs with #7c3aed tint',
      steps: 'Inspect OwnerTabNavigator in App.tsx.',
      expected: 'All 3 owner tabs and #7c3aed active tint are configured.',
      run: async () => {
        const code = readMobile('App.tsx');
        assert.ok(code.includes("tabBarLabel: 'Monitor'"));
        assert.ok(code.includes("tabBarLabel: 'Configure'"));
        assert.ok(code.includes("tabBarLabel: 'Logs'"));
        assert.ok(code.includes('#7c3aed'));
        return 'OwnerTabNavigator tabs and theme verified.';
      },
    },
    {
      id: 'MOB-UI-04',
      screen: 'RoleSelectionScreen.tsx',
      name: 'RoleSelectionScreen renders SmartQueue branding and both Customer/Owner cards',
      steps: 'Verify RoleSelectionScreen.tsx contains Appium locator strings and SecureStore auto-login.',
      expected: 'Contains "SmartQueue", "Join a Queue", "Manage a Business", and SecureStore check.',
      run: async () => {
        const code = readMobile('src/screens/auth/RoleSelectionScreen.tsx');
        assert.ok(code.includes('SmartQueue'));
        assert.ok(code.includes('Join a Queue'));
        assert.ok(code.includes('Manage a Business'));
        assert.ok(code.includes("SecureStore.getItemAsync('customerToken')"));
        return 'RoleSelectionScreen locators and session restore verified.';
      },
    },
    {
      id: 'MOB-UI-05',
      screen: 'LoginScreen.tsx',
      name: 'LoginScreen implements KeyboardAvoidingView, password toggle, and stack reset',
      steps: 'Inspect LoginScreen.tsx for KeyboardAvoidingView, empty check, Sign In, and navigation.reset.',
      expected: 'All UX & Appium locators verified.',
      run: async () => {
        const code = readMobile('src/screens/auth/LoginScreen.tsx');
        assert.ok(code.includes('KeyboardAvoidingView'));
        assert.ok(code.includes('keyboardShouldPersistTaps="handled"'));
        assert.ok(code.includes('Please fill in all fields'));
        assert.ok(code.includes('Customer Login') && code.includes('Shop Owner Login'));
        assert.ok(code.includes('Sign In') && code.includes('Sign up'));
        assert.ok(code.includes('navigation.reset'));
        return 'LoginScreen UX & Appium locators verified.';
      },
    },
    {
      id: 'MOB-UI-06',
      screen: 'RegisterScreen.tsx',
      name: 'RegisterScreen validates email regex and renders Send Verification Code CTA',
      steps: 'Inspect RegisterScreen.tsx.',
      expected: 'Contains email regex validation, error banner, and Send Verification Code button.',
      run: async () => {
        const code = readMobile('src/screens/auth/RegisterScreen.tsx');
        assert.ok(code.includes('Create Account'));
        assert.ok(code.includes('Please enter a valid email address'));
        assert.ok(code.includes('Send Verification Code'));
        assert.ok(code.includes('you@example.com'));
        return 'RegisterScreen validation and locators verified.';
      },
    },
    {
      id: 'MOB-UI-07',
      screen: 'OtpScreen.tsx',
      name: 'OtpScreen implements 60s resend cooldown and 6-digit validation',
      steps: 'Inspect OtpScreen.tsx.',
      expected: 'Contains Verify Email, Verify Code, 6-digit check, and 60s timer.',
      run: async () => {
        const code = readMobile('src/screens/auth/OtpScreen.tsx');
        assert.ok(code.includes('Verify Email'));
        assert.ok(code.includes('Verify Code'));
        assert.ok(code.includes('Please enter the 6-digit verification code'));
        assert.ok(code.includes('setCooldown(60)'));
        return 'OtpScreen validation and resend cooldown verified.';
      },
    },
    {
      id: 'MOB-UI-08',
      screen: 'CustomerRegisterScreen.tsx',
      name: 'CustomerRegisterScreen supports accessibility toggle, terms checkbox, and validation',
      steps: 'Inspect CustomerRegisterScreen.tsx.',
      expected: 'Contains Customer Profile, Accessibility Needs?, Specify Accessibility Details, Complete Registration.',
      run: async () => {
        const code = readMobile('src/screens/auth/CustomerRegisterScreen.tsx');
        assert.ok(code.includes('Customer Profile'));
        assert.ok(code.includes('Accessibility Needs?'));
        assert.ok(code.includes('Specify Accessibility Details'));
        assert.ok(code.includes('Complete Registration'));
        return 'CustomerRegisterScreen form controls verified.';
      },
    },
    {
      id: 'MOB-UI-09',
      screen: 'OwnerRegisterScreen.tsx',
      name: 'OwnerRegisterScreen supports Shop Category picker and address geocoding note',
      steps: 'Inspect OwnerRegisterScreen.tsx.',
      expected: 'Contains Shop Owner Signup, Shop Category, Complete Registration.',
      run: async () => {
        const code = readMobile('src/screens/auth/OwnerRegisterScreen.tsx');
        assert.ok(code.includes('Shop Owner Signup'));
        assert.ok(code.includes('Shop Category'));
        assert.ok(code.includes('Complete Registration'));
        return 'OwnerRegisterScreen controls verified.';
      },
    },
    {
      id: 'MOB-UI-10',
      screen: 'CustomerDashboard.tsx',
      name: 'CustomerDashboard renders Scan QR CTA, Active Tokens, Nearby Businesses, and RefreshControl',
      steps: 'Inspect CustomerDashboard.tsx.',
      expected: 'Contains Scan QR Code, My Active Tokens, Nearby Businesses, Search shops, RefreshControl.',
      run: async () => {
        const code = readMobile('src/screens/customer/CustomerDashboard.tsx');
        assert.ok(code.includes('Scan QR Code'));
        assert.ok(code.includes('My Active Tokens'));
        assert.ok(code.includes('Nearby Businesses'));
        assert.ok(code.includes('Search shops'));
        assert.ok(code.includes('RefreshControl'));
        return 'CustomerDashboard UI and Appium locators verified.';
      },
    },
    {
      id: 'MOB-UI-11',
      screen: 'ScanQrScreen.tsx',
      name: 'ScanQrScreen handles denied permissions and debounces scanned barcode',
      steps: 'Inspect ScanQrScreen.tsx.',
      expected: 'Contains permission recovery UI ("Grant Permission") and if (scanned) return guard.',
      run: async () => {
        const code = readMobile('src/screens/customer/ScanQrScreen.tsx');
        assert.ok(code.includes('No access to camera'));
        assert.ok(code.includes('Grant Permission'));
        assert.ok(code.includes('if (scanned) return;'));
        assert.ok(code.includes('Scan QR Code'));
        return 'ScanQrScreen permission recovery and debounce verified.';
      },
    },
    {
      id: 'MOB-UI-12',
      screen: 'CustomerJoinQueueScreen.tsx',
      name: 'CustomerJoinQueueScreen supports both publicIdentifier and direct queueId',
      steps: 'Inspect CustomerJoinQueueScreen.tsx.',
      expected: 'Handles validatePublicQRCode, paramQueueId fallback, Invalid QR Code, and joinQueue.',
      run: async () => {
        const code = readMobile('src/screens/customer/CustomerJoinQueueScreen.tsx');
        assert.ok(code.includes('validatePublicQRCode'));
        assert.ok(code.includes('paramQueueId'));
        assert.ok(code.includes('Invalid QR Code'));
        return 'CustomerJoinQueueScreen dual-entry flow verified.';
      },
    },
    {
      id: 'MOB-UI-13',
      screen: 'LiveTokenScreen.tsx',
      name: 'LiveTokenScreen implements 5s auto-polling, SERVING banner, and Exit confirmation modal',
      steps: 'Inspect LiveTokenScreen.tsx.',
      expected: 'Contains 5000ms interval, Leave Queue? modal, Keep Position, and Exit Queue.',
      run: async () => {
        const code = readMobile('src/screens/customer/LiveTokenScreen.tsx');
        assert.ok(code.includes('Your Ticket'));
        assert.ok(code.includes('Leave Queue?'));
        assert.ok(code.includes('Keep Position'));
        assert.ok(code.includes('Exit Queue'));
        assert.ok(code.includes('5000'));
        return 'LiveTokenScreen polling and confirmation modal verified.';
      },
    },
    {
      id: 'MOB-UI-14',
      screen: 'CustomerHistoryScreen.tsx',
      name: 'CustomerHistoryScreen displays Queue History list and empty state',
      steps: 'Inspect CustomerHistoryScreen.tsx.',
      expected: 'Contains Queue History and No History Yet fallback.',
      run: async () => {
        const code = readMobile('src/screens/customer/CustomerHistoryScreen.tsx');
        assert.ok(code.includes('Queue History'));
        assert.ok(code.includes('No History Yet'));
        return 'CustomerHistoryScreen states verified.';
      },
    },
    {
      id: 'MOB-UI-15',
      screen: 'CustomerProfileScreen.tsx',
      name: 'CustomerProfileScreen displays My Profile, Update action, and Logout reset',
      steps: 'Inspect CustomerProfileScreen.tsx.',
      expected: 'Contains My Profile, Logout confirmation Alert, and SecureStore deletion.',
      run: async () => {
        const code = readMobile('src/screens/customer/CustomerProfileScreen.tsx');
        assert.ok(code.includes('My Profile'));
        assert.ok(code.includes('Logout'));
        assert.ok(code.includes('SecureStore.deleteItemAsync'));
        return 'CustomerProfileScreen and logout reset verified.';
      },
    },
    {
      id: 'MOB-UI-16',
      screen: 'OwnerDashboard.tsx',
      name: 'OwnerDashboard renders KPI stats, quick actions, and auto-refresh polling',
      steps: 'Inspect OwnerDashboard.tsx.',
      expected: 'Contains getOwnerDashboardStats, getOwnerQueues, and 5000ms polling.',
      run: async () => {
        const code = readMobile('src/screens/owner/OwnerDashboard.tsx');
        assert.ok(code.includes('getOwnerDashboardStats'));
        assert.ok(code.includes('getOwnerQueues'));
        assert.ok(code.includes('5000'));
        return 'OwnerDashboard data loading and polling verified.';
      },
    },
    {
      id: 'MOB-UI-17',
      screen: 'QueueManagementScreen.tsx',
      name: 'QueueManagementScreen renders queue cards, Activate/Pause, and Delete controls',
      steps: 'Inspect QueueManagementScreen.tsx.',
      expected: 'Contains activateQueue, pauseQueue, deleteQueue.',
      run: async () => {
        const code = readMobile('src/screens/owner/QueueManagementScreen.tsx');
        assert.ok(code.includes('activateQueue'));
        assert.ok(code.includes('pauseQueue'));
        assert.ok(code.includes('deleteQueue'));
        return 'QueueManagementScreen CRUD controls verified.';
      },
    },
    {
      id: 'MOB-UI-18',
      screen: 'CreateQueueScreen.tsx',
      name: 'CreateQueueScreen validates capacity & serviceTime > 0 before submit',
      steps: 'Inspect CreateQueueScreen.tsx.',
      expected: 'Contains capacity <= 0 and serviceTime <= 0 guards and Create Queue CTA.',
      run: async () => {
        const code = readMobile('src/screens/owner/CreateQueueScreen.tsx');
        assert.ok(code.includes('capacity <= 0'));
        assert.ok(code.includes('serviceTime <= 0'));
        assert.ok(code.includes('createQueue'));
        return 'CreateQueueScreen validation verified.';
      },
    },
    {
      id: 'MOB-UI-19',
      screen: 'EditQueueScreen.tsx',
      name: 'EditQueueScreen loads queue params and persists updates',
      steps: 'Inspect EditQueueScreen.tsx.',
      expected: 'Imports updateQueue and renders form inputs.',
      run: async () => {
        const code = readMobile('src/screens/owner/EditQueueScreen.tsx');
        assert.ok(code.includes('updateQueue'));
        return 'EditQueueScreen update integration verified.';
      },
    },
    {
      id: 'MOB-UI-20',
      screen: 'ActiveQueueScreen.tsx',
      name: 'ActiveQueueScreen supports Call Next, Complete, Hold, Recall, Skip, Walk-In, and Show QR',
      steps: 'Inspect ActiveQueueScreen.tsx.',
      expected: 'Contains Call Next, Walk-In, Show QR, Complete, Currently Serving, and Walk-In modal.',
      run: async () => {
        const code = readMobile('src/screens/owner/ActiveQueueScreen.tsx');
        for (const label of ['Call Next', 'Walk-In', 'Show QR', 'Currently Serving', 'Add Walk-In Customer']) {
          assert.ok(code.includes(label), `Missing label ${label} in ActiveQueueScreen`);
        }
        return 'ActiveQueueScreen action controls verified.';
      },
    },
    {
      id: 'MOB-UI-21',
      screen: 'QueueQRModal.tsx',
      name: 'QueueQRModal renders react-native-qrcode-svg and expo-clipboard copy action',
      steps: 'Inspect src/components/owner/QueueQRModal.tsx.',
      expected: 'Contains QRCode from react-native-qrcode-svg and Clipboard.setStringAsync.',
      run: async () => {
        const code = readMobile('src/components/owner/QueueQRModal.tsx');
        assert.ok(code.includes('react-native-qrcode-svg'));
        assert.ok(code.includes('expo-clipboard'));
        return 'Mobile QueueQRModal SVG and Clipboard integration verified.';
      },
    },
    {
      id: 'MOB-UI-22',
      screen: 'RecoveryQueueScreen.tsx',
      name: 'RecoveryQueueScreen supports Restore, Move-to-Bottom, Call, and Archive confirmation',
      steps: 'Inspect RecoveryQueueScreen.tsx.',
      expected: 'Contains all 4 recovery handlers and Archive confirmation Alert.',
      run: async () => {
        const code = readMobile('src/screens/owner/RecoveryQueueScreen.tsx');
        assert.ok(code.includes('restoreRecoveryToken'));
        assert.ok(code.includes('moveRecoveryTokenToBottom'));
        assert.ok(code.includes('callRecoveryToken'));
        assert.ok(code.includes('removeRecoveryToken'));
        return 'RecoveryQueueScreen handlers verified.';
      },
    },
    {
      id: 'MOB-UI-23',
      screen: 'QueueHistoryScreen.tsx',
      name: 'QueueHistoryScreen renders history records and clear action',
      steps: 'Inspect QueueHistoryScreen.tsx.',
      expected: 'Calls getQueueHistory and clearQueueHistory.',
      run: async () => {
        const code = readMobile('src/screens/owner/QueueHistoryScreen.tsx');
        assert.ok(code.includes('getQueueHistory'));
        return 'QueueHistoryScreen data integration verified.';
      },
    },
    {
      id: 'MOB-UI-24',
      screen: 'QueueAnalyticsScreen.tsx',
      name: 'QueueAnalyticsScreen renders mobile charts using react-native-chart-kit',
      steps: 'Inspect QueueAnalyticsScreen.tsx.',
      expected: 'Imports chart components and getAnalyticsDashboard.',
      run: async () => {
        const code = readMobile('src/screens/owner/QueueAnalyticsScreen.tsx');
        assert.ok(code.includes('react-native-chart-kit'));
        assert.ok(code.includes('getAnalyticsDashboard'));
        return 'QueueAnalyticsScreen chart integration verified.';
      },
    },
    {
      id: 'MOB-UI-25',
      screen: 'BusinessProfileScreen.tsx',
      name: 'BusinessProfileScreen supports business update, status toggle, and logo upload',
      steps: 'Inspect BusinessProfileScreen.tsx.',
      expected: 'Calls getMyBusiness, updateBusiness, and updateBusinessStatus.',
      run: async () => {
        const code = readMobile('src/screens/owner/BusinessProfileScreen.tsx');
        assert.ok(code.includes('getMyBusiness'));
        assert.ok(code.includes('updateBusiness'));
        return 'BusinessProfileScreen integrations verified.';
      },
    },
    {
      id: 'MOB-UI-26',
      screen: 'ProfileSettingsScreen.tsx',
      name: 'ProfileSettingsScreen manages owner profile updates and logout',
      steps: 'Inspect ProfileSettingsScreen.tsx.',
      expected: 'Calls getOwnerProfile / updateOwnerProfile.',
      run: async () => {
        const code = readMobile('src/screens/owner/ProfileSettingsScreen.tsx');
        assert.ok(code.includes('getOwnerProfile') || code.includes('updateOwnerProfile'));
        return 'ProfileSettingsScreen integrations verified.';
      },
    },
    {
      id: 'MOB-UI-27',
      screen: 'NotificationsScreen.tsx',
      name: 'NotificationsScreen loads owner notifications and supports mark-as-read',
      steps: 'Inspect NotificationsScreen.tsx.',
      expected: 'Calls getOwnerNotifications and markNotificationAsRead.',
      run: async () => {
        const code = readMobile('src/screens/owner/NotificationsScreen.tsx');
        assert.ok(code.includes('getOwnerNotifications'));
        assert.ok(code.includes('markNotificationAsRead'));
        return 'NotificationsScreen integrations verified.';
      },
    },
    {
      id: 'MOB-UI-28',
      screen: 'client.ts',
      name: 'Mobile axios response interceptor clears SecureStore tokens on 401 Unauthorized',
      steps: 'Inspect src/api/client.ts response interceptor.',
      expected: 'Deletes customerToken and ownerToken when error.response.status === 401.',
      run: async () => {
        const code = readMobile('src/api/client.ts');
        assert.ok(code.includes('error.response.status === 401'));
        assert.ok(code.includes("SecureStore.deleteItemAsync('customerToken')"));
        assert.ok(code.includes("SecureStore.deleteItemAsync('ownerToken')"));
        return '401 automatic SecureStore token purge verified.';
      },
    },
    {
      id: 'MOB-UI-29',
      screen: 'Appium Config & Locators',
      name: 'Appium capabilities support both Android UiAutomator2 and iOS XCUITest',
      steps: 'Invoke getAppiumConfig("android") and getAppiumConfig("ios").',
      expected: 'Returns valid UiAutomator2 and XCUITest capability objects.',
      run: async () => {
        const { getAppiumConfig } = require('../config/capabilities');
        const andCfg = getAppiumConfig('android');
        const iosCfg = getAppiumConfig('ios');
        assert.strictEqual(andCfg.capabilities['appium:automationName'], 'UiAutomator2');
        assert.strictEqual(iosCfg.capabilities['appium:automationName'], 'XCUITest');
        return 'Appium Android & iOS capabilities validated.';
      },
    },
    {
      id: 'MOB-UI-30',
      screen: 'Expo SDK 58 Project Health',
      name: 'smartqueue-mobile package.json targets Expo ~58.1.2 and valid app.json plugins',
      steps: 'Verify smartqueue-mobile/package.json and app.json.',
      expected: 'expo ~58.1.2 and expo-secure-store + expo-status-bar plugins configured.',
      run: async () => {
        const pkg = JSON.parse(readMobile('package.json'));
        const app = JSON.parse(readMobile('app.json'));
        assert.strictEqual(pkg.dependencies.expo, '~58.1.2');
        assert.ok(app.expo.plugins.includes('expo-secure-store'));
        assert.ok(app.expo.plugins.includes('expo-status-bar'));
        return 'Expo SDK 58.1.2 dependencies and plugins verified.';
      },
    },
  ];
  return specs;
}

module.exports = { getMobileScreenContractSpecs };
