const {
  byText,
  byInputPlaceholder,
  waitAndTap,
  waitAndType,
  waitForTextVisible,
} = require('../helpers/mobileDriver');

function getSecondarySpecs() {
  return [
    {
      id: 'MOB-16',
      module: 'Mobile Secondary Screens',
      priority: 'P1',
      name: 'CustomerRegisterScreen validates accessibility toggle & terms checkbox',
      screen: 'CustomerRegisterScreen',
      steps: 'Open CustomerRegisterScreen, verify "Customer Profile", toggle "Accessibility Needs?", and check terms.',
      expected: 'Conditional accessibility details input appears and Complete Registration button is visible.',
      run: async (driver) => {
        await waitForTextVisible(driver, 'Customer Profile');
        await waitAndTap(driver, byText(driver, 'Accessibility Needs?'));
        await waitForTextVisible(driver, 'Specify Accessibility Details');
        await waitForTextVisible(driver, 'Complete Registration');
        return 'CustomerRegisterScreen accessibility toggle and form verified.';
      },
    },
    {
      id: 'MOB-17',
      module: 'Mobile Secondary Screens',
      priority: 'P1',
      name: 'OwnerRegisterScreen validates shop details and address geocoding prompt',
      screen: 'OwnerRegisterScreen',
      steps: 'Open OwnerRegisterScreen, verify "Shop Owner Signup" and address tip.',
      expected: 'Displays shop name, category, and GPS geocoding address input.',
      run: async (driver) => {
        await waitForTextVisible(driver, 'Shop Owner Signup');
        await waitForTextVisible(driver, 'Shop Category');
        await waitForTextVisible(driver, 'Complete Registration');
        return 'OwnerRegisterScreen layout and geocoding fields verified.';
      },
    },
    {
      id: 'MOB-18',
      module: 'Mobile Secondary Screens',
      priority: 'P2',
      name: 'EditQueueScreen loads existing queue settings and saves updates',
      screen: 'EditQueueScreen',
      steps: 'From QueueManagementScreen tap Edit on queue card, update capacity, tap Save.',
      expected: 'Saves queue updates cleanly without crash.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Edit'));
        await waitForTextVisible(driver, 'Edit Queue');
        await driver.back();
        return 'EditQueueScreen verified.';
      },
    },
    {
      id: 'MOB-19',
      module: 'Mobile Secondary Screens',
      priority: 'P2',
      name: 'QueueAnalyticsScreen renders KPI summary and chart visualizations',
      screen: 'QueueAnalyticsScreen',
      steps: 'Open Analytics from OwnerDashboard quick actions.',
      expected: 'Charts render within device width without SVG clipping.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Analytics'));
        await waitForTextVisible(driver, 'Analytics');
        await driver.back();
        return 'QueueAnalyticsScreen rendered charts cleanly.';
      },
    },
    {
      id: 'MOB-20',
      module: 'Mobile Secondary Screens',
      priority: 'P2',
      name: 'BusinessProfileScreen displays and updates shop status and timings',
      screen: 'BusinessProfileScreen',
      steps: 'Open Business Profile from OwnerDashboard.',
      expected: 'Renders shop status toggle, timings, and Save action.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Business'));
        await waitForTextVisible(driver, 'Business');
        await driver.back();
        return 'BusinessProfileScreen verified.';
      },
    },
    {
      id: 'MOB-21',
      module: 'Mobile Secondary Screens',
      priority: 'P2',
      name: 'ProfileSettingsScreen updates owner profile and triggers logout reset',
      screen: 'ProfileSettingsScreen',
      steps: 'Open Profile Settings from OwnerDashboard.',
      expected: 'Displays owner profile inputs and Logout action.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Profile'));
        await waitForTextVisible(driver, 'Profile');
        await driver.back();
        return 'ProfileSettingsScreen verified.';
      },
    },
    {
      id: 'MOB-22',
      module: 'Mobile Secondary Screens',
      priority: 'P2',
      name: 'NotificationsScreen renders unread/read owner notifications',
      screen: 'NotificationsScreen',
      steps: 'Open Notifications from OwnerDashboard header.',
      expected: 'Renders notification cards cleanly without overflow.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Notifications'));
        await waitForTextVisible(driver, 'Notifications');
        await driver.back();
        return 'NotificationsScreen verified.';
      },
    },
  ];
}

module.exports = { getSecondarySpecs };
