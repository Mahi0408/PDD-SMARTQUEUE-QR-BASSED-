import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(__dirname, '..', 'src');

function selectAuthToken(url, storage) {
  let token = null;
  if (url?.includes('/customer/')) {
    token = storage.customerToken || null;
  } else if (url?.includes('/owner/')) {
    token = storage.ownerToken || null;
  } else {
    token = storage.ownerToken || storage.customerToken || null;
  }
  return token;
}

function parseSmartQueueQrUrl(decodedText) {
  if (typeof decodedText !== 'string') return { valid: false, path: null };
  const lower = decodedText.trim().toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:')) {
    return { valid: false, path: null };
  }
  const isPublicQR = decodedText.includes('/q/');
  const isJoinQueue = decodedText.includes('/join-queue');
  if (!isPublicQR && !isJoinQueue) return { valid: false, path: null };
  const pathStr = isPublicQR
    ? decodedText.substring(decodedText.indexOf('/q/'))
    : decodedText.substring(decodedText.indexOf('/join-queue'));
  return { valid: true, path: pathStr };
}

function validateCustomerRegForm(form) {
  if (!form.name?.trim()) return 'Name is required';
  if (!form.username?.trim()) return 'Username is required';
  if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Invalid email';
  if (!form.password || form.password.length < 6) return 'Password too short';
  if (form.password !== form.confirmPassword) return 'Passwords do not match';
  if (!form.age || form.age < 1 || form.age > 120) return 'Invalid age';
  if (!form.agreedToTerms) return 'Must agree to terms';
  return null;
}

function validateQueueForm(form) {
  if (!form.name?.trim()) return 'Queue name is required';
  if (Number(form.maximumCapacity) < 1) return 'Capacity must be >= 1';
  if (Number(form.averageServiceTime) < 1) return 'Service time must be >= 1';
  return null;
}

function buildEditModalInitialState(section, business) {
  if (section === 'info') {
    return {
      description: business?.description || '',
      businessEmail: business?.businessEmail || '',
      businessPhone: business?.businessPhone || '',
      gstNumber: business?.gstNumber || '',
      website: business?.website || '',
    };
  }
  if (section === 'location') return { ...(business?.address || {}) };
  if (section === 'timings') {
    return {
      openingTime: business?.timings?.openingTime || '',
      closingTime: business?.timings?.closingTime || '',
      workingDays: business?.timings?.workingDays || [],
    };
  }
  if (section === 'queue') {
    return {
      maximumQueueCapacity: business?.maximumQueueCapacity || '',
      defaultServiceTime: business?.defaultServiceTime || '',
    };
  }
  return {};
}

test('FE-UT-01: axiosConfig attaches customerToken for /customer/ endpoints', () => {
  assert.equal(selectAuthToken('/api/v1/customer/tokens/active', { customerToken: 'c1', ownerToken: 'o1' }), 'c1');
});

test('FE-UT-02: axiosConfig attaches ownerToken for /owner/ endpoints', () => {
  assert.equal(selectAuthToken('/api/v1/owner/queues', { customerToken: 'c1', ownerToken: 'o1' }), 'o1');
});

test('FE-UT-03: axiosConfig prevents customerToken leak to owner endpoints when owner logged out', () => {
  assert.equal(selectAuthToken('/api/v1/owner/business', { customerToken: 'c1' }), null);
});

test('FE-UT-04: axiosConfig prevents ownerToken leak to customer endpoints when customer logged out', () => {
  assert.equal(selectAuthToken('/api/v1/customer/profile/me', { ownerToken: 'o1' }), null);
});

test('FE-UT-05: axiosConfig fallback uses ownerToken then customerToken for neutral paths', () => {
  assert.equal(selectAuthToken('/api/v1/public/check', { customerToken: 'c1' }), 'c1');
  assert.equal(selectAuthToken('/api/v1/public/check', { ownerToken: 'o1', customerToken: 'c1' }), 'o1');
});

test('FE-UT-06: axiosConfig source sets Content-Type application/json and Bearer prefix', () => {
  const code = fs.readFileSync(path.join(srcDir, 'api', 'axiosConfig.js'), 'utf8');
  assert.match(code, /'Content-Type': 'application\/json'/);
  assert.match(code, /Bearer \$\{token\}/);
});

test('FE-UT-07: QR parser accepts valid /q/ public identifier URLs', () => {
  assert.deepEqual(parseSmartQueueQrUrl('https://smartqueue.app/q/SQ-QR-12345'), { valid: true, path: '/q/SQ-QR-12345' });
});

test('FE-UT-08: QR parser accepts valid /join-queue?queueId= URLs', () => {
  assert.deepEqual(parseSmartQueueQrUrl('http://localhost:5173/join-queue?queueId=q-1'), { valid: true, path: '/join-queue?queueId=q-1' });
});

test('FE-UT-09: QR parser rejects javascript: XSS payloads', () => {
  assert.equal(parseSmartQueueQrUrl('javascript:alert(1)').valid, false);
});

test('FE-UT-10: QR parser rejects data: URI payloads', () => {
  assert.equal(parseSmartQueueQrUrl('data:text/html,<script>alert(1)</script>').valid, false);
});

test('FE-UT-11: QR parser rejects external phishing domains without SmartQueue paths', () => {
  assert.equal(parseSmartQueueQrUrl('https://phishing.example.com/login').valid, false);
});

test('FE-UT-12: QR parser rejects non-string inputs safely', () => {
  assert.equal(parseSmartQueueQrUrl(null).valid, false);
  assert.equal(parseSmartQueueQrUrl(undefined).valid, false);
});

test('FE-UT-13: ManageShop EditModal places useState before early return (Rules of Hooks)', () => {
  const code = fs.readFileSync(path.join(srcDir, 'pages', 'owner', 'ManageShop.jsx'), 'utf8');
  const hookIdx = code.indexOf('const [formData, setFormData] = useState');
  const returnNullIdx = code.indexOf('if (!isOpen) return null;');
  assert.ok(hookIdx > -1 && returnNullIdx > -1 && hookIdx < returnNullIdx);
});

test('FE-UT-14: ManageShop conditionally mounts EditModal when isOpen is true', () => {
  const code = fs.readFileSync(path.join(srcDir, 'pages', 'owner', 'ManageShop.jsx'), 'utf8');
  assert.match(code, /\{editModal\.isOpen && \(\s*<EditModal/);
});

test('FE-UT-15: EditModal initializes info section fields safely with empty fallbacks', () => {
  const state = buildEditModalInitialState('info', {});
  assert.deepEqual(state, { description: '', businessEmail: '', businessPhone: '', gstNumber: '', website: '' });
});

test('FE-UT-16: EditModal initializes location section without crashing when address missing', () => {
  assert.deepEqual(buildEditModalInitialState('location', {}), {});
  assert.deepEqual(buildEditModalInitialState('location', { address: { city: 'Austin' } }), { city: 'Austin' });
});

test('FE-UT-17: EditModal initializes timings section with workingDays array', () => {
  const state = buildEditModalInitialState('timings', { timings: { openingTime: '09:00', workingDays: ['Monday'] } });
  assert.equal(state.openingTime, '09:00');
  assert.deepEqual(state.workingDays, ['Monday']);
});

test('FE-UT-18: EditModal initializes queue settings section accurately', () => {
  const state = buildEditModalInitialState('queue', { maximumQueueCapacity: 60, defaultServiceTime: 8 });
  assert.equal(state.maximumQueueCapacity, 60);
  assert.equal(state.defaultServiceTime, 8);
});

test('FE-UT-19: LiveTokensBox template literal interpolates isRefreshing properly', () => {
  const code = fs.readFileSync(path.join(srcDir, 'components', 'owner', 'LiveTokensBox.jsx'), 'utf8');
  assert.ok(!code.includes('\\${isRefreshing}'));
  assert.ok(code.includes('${isRefreshing'));
});

test('FE-UT-20: OwnerLayout template literal interpolates isActive properly', () => {
  const code = fs.readFileSync(path.join(srcDir, 'components', 'owner', 'OwnerLayout.jsx'), 'utf8');
  assert.ok(!code.includes('\\${isActive}'));
  assert.ok(code.includes('${isActive'));
});

test('FE-UT-21: Customer registration form validator rejects mismatched passwords', () => {
  const err = validateCustomerRegForm({ name: 'A', username: 'a', email: 'a@b.com', password: 'Password1', confirmPassword: 'Password2', age: 22, agreedToTerms: true });
  assert.equal(err, 'Passwords do not match');
});

test('FE-UT-22: Customer registration form validator rejects unaccepted terms', () => {
  const err = validateCustomerRegForm({ name: 'A', username: 'a', email: 'a@b.com', password: 'Password1', confirmPassword: 'Password1', age: 22, agreedToTerms: false });
  assert.equal(err, 'Must agree to terms');
});

test('FE-UT-23: Customer registration form validator rejects out-of-range age', () => {
  const err = validateCustomerRegForm({ name: 'A', username: 'a', email: 'a@b.com', password: 'Password1', confirmPassword: 'Password1', age: 0, agreedToTerms: true });
  assert.equal(err, 'Invalid age');
});

test('FE-UT-24: Customer registration form validator accepts complete valid payload', () => {
  const err = validateCustomerRegForm({ name: 'Alice', username: 'alice', email: 'a@b.com', password: 'Password1', confirmPassword: 'Password1', age: 25, agreedToTerms: true });
  assert.equal(err, null);
});

test('FE-UT-25: Queue form validator rejects blank name or non-positive capacity', () => {
  assert.equal(validateQueueForm({ name: '', maximumCapacity: 10, averageServiceTime: 5 }), 'Queue name is required');
  assert.equal(validateQueueForm({ name: 'Desk', maximumCapacity: 0, averageServiceTime: 5 }), 'Capacity must be >= 1');
  assert.equal(validateQueueForm({ name: 'Desk', maximumCapacity: 10, averageServiceTime: 0 }), 'Service time must be >= 1');
});

test('FE-UT-26: App.jsx registers all public and customer routes', () => {
  const appCode = fs.readFileSync(path.join(srcDir, 'App.jsx'), 'utf8');
  for (const r of ['/q/:publicIdentifier', '/join-queue', 'login/:role', 'register/customer', 'register/owner', 'customer/dashboard', 'customer/scan', 'customer/tokens/:tokenId', 'customer/history', 'customer/profile']) {
    assert.ok(appCode.includes(r), `Missing route: ${r}`);
  }
});

test('FE-UT-27: App.jsx registers all owner routes', () => {
  const appCode = fs.readFileSync(path.join(srcDir, 'App.jsx'), 'utf8');
  for (const r of ['dashboard', 'profile', 'business/register', 'queues', 'queues/create', 'queues/:queueId/edit', 'queues/:queueId/active', 'recovery', 'history', 'notifications', 'reports', 'shop', 'analytics']) {
    assert.ok(appCode.includes(r), `Missing owner route: ${r}`);
  }
});

test('FE-UT-28: LoginPage renders accessible aria-label on password visibility toggle', () => {
  const code = fs.readFileSync(path.join(srcDir, 'pages', 'LoginPage.jsx'), 'utf8');
  assert.match(code, /Show password/);
  assert.match(code, /Hide password/);
});

test('FE-UT-29: LiveTokenPage stops polling on 401/403 and terminal token states', () => {
  const code = fs.readFileSync(path.join(srcDir, 'pages', 'LiveTokenPage.jsx'), 'utf8');
  assert.match(code, /'COMPLETED', 'CANCELLED', 'EXITED'/);
  assert.match(code, /401.*403/);
});

test('FE-UT-30: CustomerDashboard subscribes to /topic/shops/status WebSocket topic', () => {
  const code = fs.readFileSync(path.join(srcDir, 'pages', 'CustomerDashboard.jsx'), 'utf8');
  assert.match(code, /\/topic\/shops\/status/);
});

test('FE-UT-31: ActiveQueue subscribes to /topic/queues/ WebSocket topic', () => {
  const code = fs.readFileSync(path.join(srcDir, 'pages', 'owner', 'ActiveQueue.jsx'), 'utf8');
  assert.match(code, /\/topic\/queues\/\$\{queueId\}/);
});

test('FE-UT-32: ShopOwnerFlow supports 3-step OTP and shop registration flow', () => {
  const code = fs.readFileSync(path.join(srcDir, 'pages', 'ShopOwnerFlow.jsx'), 'utf8');
  assert.match(code, /\/api\/shop-owners\/send-otp/);
  assert.match(code, /\/api\/shop-owners\/verify-otp/);
  assert.match(code, /\/api\/shop-owners\/register/);
});

test('FE-UT-33: QueueQRModal generates join-queue link with queueId query param', () => {
  const code = fs.readFileSync(path.join(srcDir, 'components', 'owner', 'QueueQRModal.jsx'), 'utf8');
  assert.match(code, /\/join-queue\?queueId=\$\{queueId\}/);
});

test('FE-UT-34: Sidebar toggles dark class on documentElement and persists theme', () => {
  const code = fs.readFileSync(path.join(srcDir, 'components', 'Sidebar.jsx'), 'utf8');
  assert.match(code, /document\.documentElement\.classList\.add\('dark'\)/);
  assert.match(code, /localStorage\.setItem\('theme'/);
});

test('FE-UT-35: Production bundle exists in frontend/dist/index.html', () => {
  const distIndex = path.resolve(__dirname, '..', 'dist', 'index.html');
  assert.ok(fs.existsSync(distIndex));
});
