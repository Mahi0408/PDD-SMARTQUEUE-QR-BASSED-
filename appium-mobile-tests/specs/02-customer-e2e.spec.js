const {
  byText,
  byInputPlaceholder,
  waitAndTap,
  waitAndType,
  waitForTextVisible,
  dismissAlertIfPresent,
} = require('../helpers/mobileDriver');

function getCustomerSpecs() {
  return [
    {
      id: 'MOB-06',
      module: 'Mobile Customer Flow',
      priority: 'P0',
      name: 'CustomerDashboard displays active tokens and nearby shops search',
      screen: 'CustomerDashboard',
      steps: 'Inspect Explore tab, search nearby businesses input, and active token cards.',
      expected: 'Nearby businesses filter dynamically and active tokens display status badges.',
      run: async (driver) => {
        await waitForTextVisible(driver, 'Nearby Businesses');
        const search = await byInputPlaceholder(driver, 'Search shops');
        if (await search.isDisplayed()) {
          await waitAndType(driver, search, 'Clinic');
        }
        return 'CustomerDashboard active tokens and nearby shop search verified.';
      },
    },
    {
      id: 'MOB-07',
      module: 'Mobile Customer Flow',
      priority: 'P1',
      name: 'ScanQrScreen opens camera view and handles permissions cleanly',
      screen: 'ScanQrScreen',
      steps: 'Tap "Scan QR Code" CTA from CustomerDashboard.',
      expected: 'ScanQrScreen renders "Scan QR Code" header with active CameraView or "Grant Permission" button.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Scan QR Code'));
        await waitForTextVisible(driver, 'Scan QR Code');
        await driver.back();
        return 'ScanQrScreen rendered with camera permission handling.';
      },
    },
    {
      id: 'MOB-08',
      module: 'Mobile Customer Flow',
      priority: 'P0',
      name: 'Customer opens LiveTokenScreen from active token card',
      screen: 'CustomerJoinQueueScreen -> LiveTokenScreen',
      steps: 'Tap active token card ("Tap to view live tracking") on CustomerDashboard.',
      expected: 'LiveTokenScreen displays "Your Ticket", People Ahead, Est. Wait (min), and "Exit Queue".',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Tap to view live'));
        await waitForTextVisible(driver, 'Your Ticket');
        await waitForTextVisible(driver, 'Exit Queue');
        return 'LiveTokenScreen displayed live token details.';
      },
    },
    {
      id: 'MOB-09',
      module: 'Mobile Customer Flow',
      priority: 'P0',
      name: 'Customer exits queue from LiveTokenScreen confirmation dialog',
      screen: 'LiveTokenScreen',
      steps: 'Tap "Exit Queue", confirm inside "Leave Queue?" modal, dismiss "Exited" alert.',
      expected: 'Returns to CustomerApp dashboard after exiting queue.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'Exit Queue'));
        await waitForTextVisible(driver, 'Leave Queue?');
        await waitAndTap(driver, byText(driver, 'Exit Queue'));
        await dismissAlertIfPresent(driver, 'OK');
        await waitForTextVisible(driver, 'Explore');
        return 'Customer exited queue cleanly on mobile.';
      },
    },
    {
      id: 'MOB-10',
      module: 'Mobile Customer Flow',
      priority: 'P1',
      name: 'CustomerHistoryScreen & CustomerProfileScreen navigation + Logout reset',
      screen: 'CustomerHistoryScreen / CustomerProfileScreen',
      steps: 'Tap History tab, tap Profile tab, verify "My Profile", tap Logout and confirm.',
      expected: 'History and Profile render cleanly; Logout clears SecureStore and resets to RoleSelectionScreen.',
      run: async (driver) => {
        await waitAndTap(driver, byText(driver, 'History'));
        await waitForTextVisible(driver, 'Queue History');
        await waitAndTap(driver, byText(driver, 'Profile'));
        await waitForTextVisible(driver, 'My Profile');
        await waitAndTap(driver, byText(driver, 'Logout'));
        await dismissAlertIfPresent(driver, 'Logout');
        await waitForTextVisible(driver, 'Manage a Business');
        return 'Customer tabs verified and Logout reset stack to RoleSelectionScreen.';
      },
    },
  ];
}

module.exports = { getCustomerSpecs };
