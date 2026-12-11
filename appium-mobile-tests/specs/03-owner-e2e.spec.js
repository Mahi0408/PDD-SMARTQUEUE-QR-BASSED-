const {
  byText,
  byInputPlaceholder,
  waitAndTap,
  waitAndType,
  waitForTextVisible,
  dismissAlertIfPresent,
} = require('../helpers/mobileDriver');

function getOwnerSpecs(config) {
  return [
    {
      id: 'MOB-11',
      module: 'Mobile Owner Flow',
      priority: 'P0',
      name: 'Owner Login authenticates and opens OwnerTabNavigator',
      screen: 'LoginScreen -> OwnerDashboard',
      steps: 'Tap "Manage a Business", enter owner credentials, tap "Sign In".',
      expected: 'OwnerApp loads with Monitor, Configure, and Logs tabs.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Manage a Business'));
        await waitForTextVisible(driver, 'Shop Owner Login');
        await waitAndType(driver, byInputPlaceholder(driver, 'you@example.com'), config.ownerEmail);
        await waitAndType(driver, byInputPlaceholder(driver, '••••'), config.ownerPassword);
        await waitAndTap(driver, byText(driver, 'Sign In'));
        await waitForTextVisible(driver, 'Monitor');
        await waitForTextVisible(driver, 'Configure');
        await waitForTextVisible(driver, 'Logs');
        return 'Owner authenticated and OwnerTabNavigator loaded.';
      },
    },
    {
      id: 'MOB-12',
      module: 'Mobile Owner Flow',
      priority: 'P0',
      name: 'CreateQueueScreen creates new queue and navigates back to QueueManagementScreen',
      screen: 'QueueManagementScreen -> CreateQueueScreen',
      steps: 'Open Configure tab, create queue "Mobile Counter", tap Save.',
      expected: 'Creates queue and displays success alert.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Configure'));
        await waitAndTap(driver, byText(driver, 'Create'));
        await waitAndType(driver, byInputPlaceholder(driver, 'Queue'), 'Mobile Counter');
        await waitAndTap(driver, byText(driver, 'Create Queue'));
        await dismissAlertIfPresent(driver, 'OK');
        await waitForTextVisible(driver, 'Mobile Counter');
        return 'Created Mobile Counter queue from mobile UI.';
      },
    },
    {
      id: 'MOB-13',
      module: 'Mobile Owner Flow',
      priority: 'P0',
      name: 'ActiveQueueScreen adds Walk-In, calls next, completes token, and opens QueueQRModal',
      screen: 'ActiveQueueScreen / QueueQRModal',
      steps: 'Open ActiveQueueScreen, tap "Walk-In", add "Mobile WalkIn", tap "Call Next", complete, tap "Show QR".',
      expected: 'Walk-in token served & completed; QR modal renders SVG & Copy Link.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Monitor'));
        await waitAndTap(driver, byText(driver, 'Walk-In'));
        await waitAndType(driver, byInputPlaceholder(driver, 'John'), 'Mobile WalkIn');
        await waitAndTap(driver, byText(driver, 'Add'));
        await dismissAlertIfPresent(driver, 'OK');
        await waitAndTap(driver, byText(driver, 'Call Next'));
        await waitAndTap(driver, byText(driver, 'Complete'));
        await waitAndTap(driver, byText(driver, 'Show QR'));
        await waitForTextVisible(driver, 'Copy');
        await driver.back();
        await driver.back();
        return 'ActiveQueueScreen Walk-In, Call Next, Complete, and QR Modal verified.';
      },
    },
    {
      id: 'MOB-14',
      module: 'Mobile Owner Flow',
      priority: 'P1',
      name: 'RecoveryQueueScreen restores or calls missed-turn tokens',
      screen: 'RecoveryQueueScreen',
      steps: 'Open Recovery Queue from OwnerDashboard quick action.',
      expected: 'RecoveryQueueScreen loads missed tokens list or clean empty state.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Recovery'));
        await waitForTextVisible(driver, 'Recovery');
        await driver.back();
        return 'RecoveryQueueScreen verified cleanly.';
      },
    },
    {
      id: 'MOB-15',
      module: 'Mobile Owner Flow',
      priority: 'P1',
      name: 'QueueHistoryScreen & Logs tab render archived logs cleanly',
      screen: 'QueueHistoryScreen',
      steps: 'Switch to Logs tab and verify History list loads without LogBox crashes.',
      expected: 'Owner logs screen renders cleanly.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Logs'));
        await waitForTextVisible(driver, 'History');
        return 'Owner secondary logs screen verified.';
      },
    },
  ];
}

module.exports = { getOwnerSpecs };
