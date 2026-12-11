const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const path = require('path');
const fs = require('fs');
const os = require('os');

const SCREENSHOT_DIR = path.resolve(__dirname, '..', '..', 'reports', 'screenshots', 'web');

function findCachedChromeDriver() {
  try {
    const base = path.join(os.homedir(), '.cache', 'selenium', 'chromedriver', 'win64');
    if (!fs.existsSync(base)) return null;
    const versions = fs.readdirSync(base).sort().reverse();
    for (const v of versions) {
      const candidate = path.join(base, v, 'chromedriver.exe');
      if (fs.existsSync(candidate)) return candidate;
    }
  } catch {
    // ignore
  }
  return null;
}

async function createDriver({ headless = false, width = 1440, height = 900 } = {}) {
  const options = new chrome.Options();
  if (headless) {
    options.addArguments('--headless=new');
  }
  options.addArguments(
    `--window-size=${width},${height}`,
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream'
  );

  let service;
  const cachedDriver = process.env.CHROMEDRIVER_PATH || findCachedChromeDriver();
  if (cachedDriver) {
    service = new chrome.ServiceBuilder(cachedDriver);
  }

  const builder = new Builder().forBrowser('chrome').setChromeOptions(options);
  if (service) {
    builder.setChromeService(service);
  }
  const driver = await builder.build();
  await driver.manage().setTimeouts({ implicit: 0, pageLoad: 30000, script: 15000 });
  return driver;
}

async function waitForVisible(driver, locator, timeoutMs = 12000) {
  const el = await driver.wait(until.elementLocated(locator), timeoutMs);
  await driver.wait(until.elementIsVisible(el), timeoutMs);
  return el;
}

async function clickSafe(driver, locator, timeoutMs = 12000) {
  const el = await waitForVisible(driver, locator, timeoutMs);
  await driver.executeScript('arguments[0].scrollIntoView({block:"center"});', el);
  await driver.wait(until.elementIsEnabled(el), timeoutMs);
  try {
    await el.click();
  } catch {
    await driver.executeScript('arguments[0].click();', el);
  }
  return el;
}

async function typeSafe(driver, locator, text, timeoutMs = 12000) {
  const el = await waitForVisible(driver, locator, timeoutMs);
  await el.clear();
  await el.sendKeys(text);
  return el;
}

async function waitForUrlIncludes(driver, fragment, timeoutMs = 12000) {
  await driver.wait(until.urlContains(fragment), timeoutMs);
  return driver.getCurrentUrl();
}

async function waitForText(driver, textFragment, timeoutMs = 12000) {
  const locator = By.xpath(`//*[contains(normalize-space(.), "${textFragment.replace(/"/g, '\\"')}")]`);
  return waitForVisible(driver, locator, timeoutMs);
}

async function acceptAlertIfPresent(driver, timeoutMs = 3000) {
  try {
    await driver.wait(until.alertIsPresent(), timeoutMs);
    const alert = await driver.switchTo().alert();
    const text = await alert.getText();
    await alert.accept();
    return text;
  } catch {
    return null;
  }
}

async function captureScreenshot(driver, testId) {
  try {
    if (!fs.existsSync(SCREENSHOT_DIR)) {
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    }
    const safeName = `${testId.replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}.png`;
    const fullPath = path.join(SCREENSHOT_DIR, safeName);
    const png = await driver.takeScreenshot();
    fs.writeFileSync(fullPath, png, 'base64');
    return fullPath;
  } catch {
    return '';
  }
}

module.exports = {
  By,
  until,
  createDriver,
  waitForVisible,
  clickSafe,
  typeSafe,
  waitForUrlIncludes,
  waitForText,
  acceptAlertIfPresent,
  captureScreenshot,
};
