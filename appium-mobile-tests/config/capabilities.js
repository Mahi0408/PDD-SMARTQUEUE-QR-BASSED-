const path = require('path');

function getAppiumConfig(platformOverride) {
  const platform = (platformOverride || process.env.PLATFORM || 'android').toLowerCase();

  const server = {
    hostname: process.env.APPIUM_HOST || '127.0.0.1',
    port: Number(process.env.APPIUM_PORT || 4723),
    path: process.env.APPIUM_PATH || '/',
    logLevel: process.env.WDIO_LOG_LEVEL || 'warn',
  };

  if (platform === 'ios') {
    const iosCaps = {
      platformName: 'iOS',
      'appium:automationName': 'XCUITest',
      'appium:deviceName': process.env.IOS_DEVICE_NAME || 'iPhone 15',
      'appium:platformVersion': process.env.IOS_PLATFORM_VERSION || '17.4',
      'appium:autoAcceptAlerts': true,
      'appium:noReset': false,
      'appium:newCommandTimeout': 120,
    };
    if (process.env.IOS_APP_PATH) {
      iosCaps['appium:app'] = path.resolve(process.cwd(), process.env.IOS_APP_PATH);
    } else if (process.env.IOS_BUNDLE_ID) {
      iosCaps['appium:bundleId'] = process.env.IOS_BUNDLE_ID;
    }
    return { platform: 'iOS', server, capabilities: iosCaps };
  }

  const androidCaps = {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': process.env.ANDROID_DEVICE_NAME || 'emulator-5554',
    'appium:platformVersion': process.env.ANDROID_PLATFORM_VERSION || '14',
    'appium:autoGrantPermissions': true,
    'appium:noReset': false,
    'appium:newCommandTimeout': 120,
  };

  if (process.env.ANDROID_APP_PATH) {
    androidCaps['appium:app'] = path.resolve(process.cwd(), process.env.ANDROID_APP_PATH);
  }
  if (process.env.ANDROID_APP_PACKAGE) {
    androidCaps['appium:appPackage'] = process.env.ANDROID_APP_PACKAGE;
  }
  if (process.env.ANDROID_APP_ACTIVITY) {
    androidCaps['appium:appActivity'] = process.env.ANDROID_APP_ACTIVITY;
  }

  return { platform: 'Android', server, capabilities: androidCaps };
}

module.exports = { getAppiumConfig };
