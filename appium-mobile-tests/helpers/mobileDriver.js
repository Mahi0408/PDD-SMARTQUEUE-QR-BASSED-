const { remote } = require('webdriverio');
const path = require('path');
const fs = require('fs');

const SCREENSHOT_DIR = path.resolve(__dirname, '..', '..', 'reports', 'screenshots', 'mobile');

async function initMobileDriver(appiumConfig) {
  return remote({
    hostname: appiumConfig.server.hostname,
    port: appiumConfig.server.port,
    path: appiumConfig.server.path,
    logLevel: appiumConfig.server.logLevel,
    capabilities: appiumConfig.capabilities,
  });
}

function byText(driver, text) {
  const isIOS = (driver.capabilities.platformName || '').toLowerCase() === 'ios';
  if (isIOS) {
    return driver.$(`-ios predicate string:label CONTAINS "${text}" OR name CONTAINS "${text}" OR value CONTAINS "${text}"`);
  }
  return driver.$(`android=new UiSelector().textContains("${text}")`);
}

function byExactText(driver, text) {
  const isIOS = (driver.capabilities.platformName || '').toLowerCase() === 'ios';
  if (isIOS) {
    return driver.$(`-ios predicate string:label == "${text}" OR name == "${text}"`);
  }
  return driver.$(`android=new UiSelector().text("${text}")`);
}

function byInputPlaceholder(driver, placeholderFragment) {
  const isIOS = (driver.capabilities.platformName || '').toLowerCase() === 'ios';
  if (isIOS) {
    return driver.$(`-ios predicate string:placeholderValue CONTAINS "${placeholderFragment}" OR value CONTAINS "${placeholderFragment}"`);
  }
  return driver.$(`//android.widget.EditText[contains(@text, "${placeholderFragment}") or contains(@hint, "${placeholderFragment}")]`);
}

async function waitAndTap(driver, selectorOrElement, timeoutMs = 15000) {
  const el = typeof selectorOrElement === 'string' ? await driver.$(selectorOrElement) : await selectorOrElement;
  await el.waitForDisplayed({ timeout: timeoutMs });
  await el.click();
  return el;
}

async function waitAndType(driver, selectorOrElement, value, timeoutMs = 15000) {
  const el = typeof selectorOrElement === 'string' ? await driver.$(selectorOrElement) : await selectorOrElement;
  await el.waitForDisplayed({ timeout: timeoutMs });
  await el.clearValue();
  await el.setValue(value);
  return el;
}

async function waitForTextVisible(driver, text, timeoutMs = 15000) {
  const el = await byText(driver, text);
  await el.waitForDisplayed({ timeout: timeoutMs });
  return el;
}

async function dismissAlertIfPresent(driver, buttonText = 'OK') {
  try {
    const btn = await byText(driver, buttonText);
    if (await btn.isDisplayed()) {
      await btn.click();
      return true;
    }
  } catch {
    // No alert displayed
  }
  return false;
}

async function captureMobileScreenshot(driver, testId) {
  try {
    if (!fs.existsSync(SCREENSHOT_DIR)) {
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    }
    const filePath = path.join(SCREENSHOT_DIR, `${testId}_${Date.now()}.png`);
    await driver.saveScreenshot(filePath);
    return filePath;
  } catch {
    return '';
  }
}

module.exports = {
  initMobileDriver,
  byText,
  byExactText,
  byInputPlaceholder,
  waitAndTap,
  waitAndType,
  waitForTextVisible,
  dismissAlertIfPresent,
  captureMobileScreenshot,
};
