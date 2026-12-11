const {
  byText,
  byInputPlaceholder,
  waitAndTap,
  waitAndType,
  waitForTextVisible,
} = require('../helpers/mobileDriver');

function getAuthSpecs(config) {
  return [
    {
      id: 'MOB-01',
      module: 'Mobile Auth & Onboarding',
      priority: 'P0',
      name: 'RoleSelectionScreen renders Join a Queue and Manage a Business cards',
      screen: 'RoleSelectionScreen',
      steps: 'Launch SmartQueue mobile app and verify SmartQueue title, "Join a Queue", and "Manage a Business".',
      expected: 'RoleSelectionScreen displays both Customer and Owner role cards.',
      run: async (driver) => {
        await waitForTextVisible(driver, 'SmartQueue');
        await waitForTextVisible(driver, 'Join a Queue');
        await waitForTextVisible(driver, 'Manage a Business');
        return 'RoleSelectionScreen rendered Customer & Owner cards.';
      },
    },
    {
      id: 'MOB-02',
      module: 'Mobile Auth & Onboarding',
      priority: 'P1',
      name: 'LoginScreen enforces required field validation on empty submit',
      screen: 'LoginScreen',
      steps: 'Tap "Join a Queue", then tap "Sign In" without entering email or password.',
      expected: 'Displays inline error "Please fill in all fields".',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Join a Queue'));
        await waitForTextVisible(driver, 'Customer Login');
        await waitAndTap(driver, byText(driver, 'Sign In'));
        await waitForTextVisible(driver, 'Please fill in all fields');
        return 'Empty login submission rejected with inline validation banner.';
      },
    },
    {
      id: 'MOB-03',
      module: 'Mobile Auth & Onboarding',
      priority: 'P1',
      name: 'RegisterScreen validates malformed email before calling /send-otp',
      screen: 'RegisterScreen',
      steps: 'Tap "Sign up" on LoginScreen, enter "invalid-email", tap "Send Verification Code".',
      expected: 'Displays "Please enter a valid email address" without advancing to OtpScreen.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Sign up'));
        await waitForTextVisible(driver, 'Create Account');
        await waitAndType(driver, byInputPlaceholder(driver, 'you@example.com'), 'invalid-email');
        await waitAndTap(driver, byText(driver, 'Send Verification Code'));
        await waitForTextVisible(driver, 'Please enter a valid email address');
        return 'RegisterScreen rejected malformed email client-side.';
      },
    },
    {
      id: 'MOB-04',
      module: 'Mobile Auth & Onboarding',
      priority: 'P1',
      name: 'RegisterScreen -> OtpScreen sends and opens Verify Email screen',
      screen: 'RegisterScreen / OtpScreen',
      steps: 'Enter unique customer email, tap "Send Verification Code", verify OtpScreen opens.',
      expected: 'Navigates to OtpScreen ("Verify Email") with "Verify Code" action.',
      run: async (driver) => {
        const tempEmail = `mob.e2e.${Date.now()}@smartqueue.test`;
        await waitAndType(driver, byInputPlaceholder(driver, 'you@example.com'), tempEmail);
        await waitAndTap(driver, byText(driver, 'Send Verification Code'));
        await waitForTextVisible(driver, 'Verify Email');
        await waitForTextVisible(driver, 'Verify Code');
        await driver.back();
        await driver.back();
        return `OTP screen triggered for ${tempEmail}.`;
      },
    },
    {
      id: 'MOB-05',
      module: 'Mobile Auth & Onboarding',
      priority: 'P0',
      name: 'Customer Login authenticates and navigates to CustomerTabNavigator',
      screen: 'LoginScreen -> CustomerDashboard',
      steps: 'Enter valid customer email & password on Customer Login and tap "Sign In".',
      expected: 'Resets stack to CustomerApp with Explore, History, and Profile bottom tabs.',
      run: async (driver) => {
        await waitAndType(driver, byInputPlaceholder(driver, 'you@example.com'), config.customerEmail);
        await waitAndType(driver, byInputPlaceholder(driver, '••••'), config.customerPassword);
        await waitAndTap(driver, byText(driver, 'Sign In'));
        await waitForTextVisible(driver, 'Explore');
        await waitForTextVisible(driver, 'History');
        await waitForTextVisible(driver, 'Profile');
        return 'Customer logged in and CustomerTabNavigator loaded.';
      },
    },
  ];
}

module.exports = { getAuthSpecs };
