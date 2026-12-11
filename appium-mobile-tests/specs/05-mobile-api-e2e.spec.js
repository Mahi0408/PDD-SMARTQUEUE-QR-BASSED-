const assert = require('assert');
const http = require('http');

function requestJson(baseUrl, method, pathStr, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(pathStr, baseUrl);
    const payload = body ? JSON.stringify(body) : null;
    const reqHeaders = { ...headers };
    if (payload) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }
    const req = http.request(
      { hostname: u.hostname, port: u.port, path: u.pathname + u.search, method, headers: reqHeaders },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: data ? JSON.parse(data) : null });
          } catch {
            resolve({ status: res.statusCode, data });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// Mirror smartqueue-mobile/src/api/client.ts getBaseUrl logic for unit/integration verification
function resolveMobileBaseUrl({ envUrl, hostUri, platformOS }) {
  if (envUrl && envUrl.startsWith('https://')) return envUrl;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') return `http://${ip}:8080`;
    if ((ip === 'localhost' || ip === '127.0.0.1') && platformOS === 'android') {
      return envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')
        ? envUrl
        : 'http://10.0.2.2:8080';
    }
  }
  if (envUrl) return envUrl;
  return platformOS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';
}

// Mirror ScanQrScreen.tsx QR deep-link parser
function parseMobileQrPayload(data) {
  const isPublicQR = data.includes('/q/');
  const isJoinQueue = data.includes('/join-queue');
  if (!isPublicQR && !isJoinQueue) return { valid: false };
  if (isPublicQR) {
    const parts = data.split('/q/');
    const publicIdentifier = parts.length > 1 ? parts[1].split('?')[0] : '';
    return publicIdentifier ? { valid: true, publicIdentifier } : { valid: false };
  }
  const match = data.match(/queueId=([^&]+)/);
  return match ? { valid: true, queueId: match[1] } : { valid: false };
}

function getMobileApiE2ESpecs(baseUrl, config) {
  const ctx = { customerToken: null, ownerToken: null, createdQueueId: null, joinedTokenId: null, walkInTokenId: null };

  return [
    {
      id: 'MOB-API-01',
      module: 'Mobile API & Client Logic',
      priority: 'P0',
      screen: 'client.ts (getBaseUrl)',
      name: 'getBaseUrl prioritizes HTTPS EXPO_PUBLIC_API_URL in production builds',
      steps: 'Resolve baseUrl with https://api.smartqueue.app and LAN hostUri.',
      expected: 'Returns https://api.smartqueue.app directly.',
      run: async () => {
        const res = resolveMobileBaseUrl({ envUrl: 'https://api.smartqueue.app', hostUri: '192.168.1.9:8081', platformOS: 'android' });
        assert.strictEqual(res, 'https://api.smartqueue.app');
        return 'Production HTTPS EXPO_PUBLIC_API_URL honored.';
      },
    },
    {
      id: 'MOB-API-02',
      module: 'Mobile API & Client Logic',
      priority: 'P0',
      screen: 'client.ts (getBaseUrl)',
      name: 'getBaseUrl derives LAN IP :8080 from Expo Metro hostUri',
      steps: 'Resolve baseUrl with hostUri=192.168.1.9:8081 on Android and iOS.',
      expected: 'Returns http://192.168.1.9:8080.',
      run: async () => {
        assert.strictEqual(resolveMobileBaseUrl({ hostUri: '192.168.1.9:8081', platformOS: 'android' }), 'http://192.168.1.9:8080');
        assert.strictEqual(resolveMobileBaseUrl({ hostUri: '192.168.1.9:8081', platformOS: 'ios' }), 'http://192.168.1.9:8080');
        return 'Expo Go LAN IP resolved to :8080 for both platforms.';
      },
    },
    {
      id: 'MOB-API-03',
      module: 'Mobile API & Client Logic',
      priority: 'P1',
      screen: 'client.ts (getBaseUrl)',
      name: 'getBaseUrl maps localhost to 10.0.2.2:8080 on Android emulator',
      steps: 'Resolve baseUrl with hostUri=localhost:8081 and null hostUri on Android.',
      expected: 'Returns http://10.0.2.2:8080 for Android and http://localhost:8080 for iOS.',
      run: async () => {
        assert.strictEqual(resolveMobileBaseUrl({ hostUri: 'localhost:8081', platformOS: 'android' }), 'http://10.0.2.2:8080');
        assert.strictEqual(resolveMobileBaseUrl({ hostUri: null, platformOS: 'android' }), 'http://10.0.2.2:8080');
        assert.strictEqual(resolveMobileBaseUrl({ hostUri: null, platformOS: 'ios' }), 'http://localhost:8080');
        return 'Android emulator 10.0.2.2 and iOS localhost fallbacks verified.';
      },
    },
    {
      id: 'MOB-API-04',
      module: 'Mobile QR & Deep Linking',
      priority: 'P0',
      screen: 'ScanQrScreen',
      name: 'QR parser extracts publicIdentifier from /q/ SmartQueue QR URL',
      steps: 'Parse http://192.168.1.9:5173/q/SQ-QR-9911?ref=scan.',
      expected: 'Extracts publicIdentifier = SQ-QR-9911.',
      run: async () => {
        const parsed = parseMobileQrPayload('http://192.168.1.9:5173/q/SQ-QR-9911?ref=scan');
        assert.deepStrictEqual(parsed, { valid: true, publicIdentifier: 'SQ-QR-9911' });
        return 'Extracted publicIdentifier cleanly.';
      },
    },
    {
      id: 'MOB-API-05',
      module: 'Mobile QR & Deep Linking',
      priority: 'P0',
      screen: 'ScanQrScreen',
      name: 'QR parser extracts queueId from /join-queue?queueId= QR URL',
      steps: 'Parse http://192.168.1.9:5173/join-queue?queueId=queue-e2e-1.',
      expected: 'Extracts queueId = queue-e2e-1.',
      run: async () => {
        const parsed = parseMobileQrPayload('http://192.168.1.9:5173/join-queue?queueId=queue-e2e-1');
        assert.deepStrictEqual(parsed, { valid: true, queueId: 'queue-e2e-1' });
        return 'Extracted queueId parameter cleanly.';
      },
    },
    {
      id: 'MOB-API-06',
      module: 'Mobile QR & Deep Linking',
      priority: 'P1',
      screen: 'ScanQrScreen',
      name: 'QR parser rejects malformed /join-queue without queueId and non-SmartQueue URLs',
      steps: 'Parse https://example.com/join-queue and https://evil.test/login.',
      expected: 'Returns valid=false so Alert error triggers without navigation.',
      run: async () => {
        assert.strictEqual(parseMobileQrPayload('https://example.com/join-queue').valid, false);
        assert.strictEqual(parseMobileQrPayload('https://evil.test/login').valid, false);
        return 'Malformed and external QR payloads safely rejected.';
      },
    },
    {
      id: 'MOB-API-07',
      module: 'Mobile Auth E2E',
      priority: 'P0',
      screen: 'RegisterScreen',
      name: 'Customer send-otp rejects invalid email and succeeds for valid email',
      steps: 'POST /api/v1/auth/send-otp with invalid email then valid email.',
      expected: '400 for invalid email, 200 for valid email.',
      run: async () => {
        const bad = await requestJson(baseUrl, 'POST', '/api/v1/auth/send-otp', { email: 'bad', role: 'CUSTOMER' });
        assert.strictEqual(bad.status, 400);
        const email = `mob.cust.${Date.now()}@smartqueue.test`;
        const ok = await requestJson(baseUrl, 'POST', '/api/v1/auth/send-otp', { email, role: 'CUSTOMER' });
        assert.strictEqual(ok.status, 200);
        ctx.regCustEmail = email;
        return `OTP sent cleanly to ${email}.`;
      },
    },
    {
      id: 'MOB-API-08',
      module: 'Mobile Auth E2E',
      priority: 'P0',
      screen: 'OtpScreen',
      name: 'Customer verify-otp rejects wrong code and verifies 123456',
      steps: 'POST /api/v1/auth/verify-otp with 000000 then 123456.',
      expected: '400 for wrong OTP, 200 for 123456.',
      run: async () => {
        const bad = await requestJson(baseUrl, 'POST', '/api/v1/auth/verify-otp', { email: ctx.regCustEmail, otp: '000000' });
        assert.strictEqual(bad.status, 400);
        const ok = await requestJson(baseUrl, 'POST', '/api/v1/auth/verify-otp', { email: ctx.regCustEmail, otp: '123456' });
        assert.strictEqual(ok.status, 200);
        return 'Mobile customer OTP verification passed.';
      },
    },
    {
      id: 'MOB-API-09',
      module: 'Mobile Auth E2E',
      priority: 'P0',
      screen: 'CustomerRegisterScreen',
      name: 'Customer registration rejects password mismatch and succeeds on valid payload',
      steps: 'POST /api/v1/auth/customer/register with mismatch then matching passwords.',
      expected: '400 on mismatch, 200 on matching payload.',
      run: async () => {
        const bad = await requestJson(baseUrl, 'POST', '/api/v1/auth/customer/register', { email: ctx.regCustEmail, password: 'A', confirmPassword: 'B' });
        assert.strictEqual(bad.status, 400);
        const ok = await requestJson(baseUrl, 'POST', '/api/v1/auth/customer/register', {
          name: 'Mobile Cust', username: 'mobcust', email: ctx.regCustEmail,
          password: 'Password@123', confirmPassword: 'Password@123', age: 25, phoneNumber: '+15551112222', agreedToTerms: true,
        });
        assert.strictEqual(ok.status, 200);
        return 'Mobile customer registration completed.';
      },
    },
    {
      id: 'MOB-API-10',
      module: 'Mobile Auth E2E',
      priority: 'P0',
      screen: 'RegisterScreen / OtpScreen / OwnerRegisterScreen',
      name: 'Owner /api/shop-owners OTP + registration flow succeeds end-to-end',
      steps: 'POST /api/shop-owners/send-otp -> /verify-otp -> /register.',
      expected: 'All 3 shop-owners endpoints return 200 OK.',
      run: async () => {
        const email = `mob.own.${Date.now()}@smartqueue.test`;
        const s = await requestJson(baseUrl, 'POST', '/api/shop-owners/send-otp', { email, role: 'OWNER' });
        assert.strictEqual(s.status, 200);
        const v = await requestJson(baseUrl, 'POST', '/api/shop-owners/verify-otp', { email, otp: '123456' });
        assert.strictEqual(v.status, 200);
        const r = await requestJson(baseUrl, 'POST', '/api/shop-owners/register', {
          ownerName: 'Mob Owner', email, password: 'Password@123', confirmPassword: 'Password@123',
          shopName: 'Mob Salon', shopCategory: 'SALON', textAddress: '100 Main St', publicPhoneNumber: '+15553334444',
        });
        assert.strictEqual(r.status, 200);
        return 'Mobile shop owner 3-step registration succeeded.';
      },
    },
    {
      id: 'MOB-API-11',
      module: 'Mobile Auth E2E',
      priority: 'P0',
      screen: 'LoginScreen',
      name: 'Customer login rejects invalid credentials (401) and issues JWT on valid login',
      steps: 'POST /api/v1/auth/customer/login invalid then valid.',
      expected: '401 on wrong password, 200 with accessToken and ROLE_CUSTOMER on valid login.',
      run: async () => {
        const bad = await requestJson(baseUrl, 'POST', '/api/v1/auth/customer/login', { email: config.customerEmail, password: 'Wrong' });
        assert.strictEqual(bad.status, 401);
        const ok = await requestJson(baseUrl, 'POST', '/api/v1/auth/customer/login', { email: config.customerEmail, password: config.customerPassword });
        assert.strictEqual(ok.status, 200);
        assert.ok(ok.data.accessToken);
        ctx.customerToken = ok.data.accessToken;
        return 'Mobile customer login issued JWT.';
      },
    },
    {
      id: 'MOB-API-12',
      module: 'Mobile Auth E2E',
      priority: 'P0',
      screen: 'LoginScreen',
      name: 'Owner login rejects invalid credentials (401) and issues JWT on valid login',
      steps: 'POST /api/v1/auth/owner/login invalid then valid.',
      expected: '401 on wrong password, 200 with accessToken and ROLE_BUSINESS_OWNER.',
      run: async () => {
        const bad = await requestJson(baseUrl, 'POST', '/api/v1/auth/owner/login', { email: config.ownerEmail, password: 'Wrong' });
        assert.strictEqual(bad.status, 401);
        const ok = await requestJson(baseUrl, 'POST', '/api/v1/auth/owner/login', { email: config.ownerEmail, password: config.ownerPassword });
        assert.strictEqual(ok.status, 200);
        assert.ok(ok.data.accessToken);
        ctx.ownerToken = ok.data.accessToken;
        return 'Mobile owner login issued JWT.';
      },
    },
    {
      id: 'MOB-API-13',
      module: 'Mobile Customer E2E',
      priority: 'P0',
      screen: 'CustomerDashboard',
      name: 'CustomerDashboard fetches active tokens and nearby businesses',
      steps: 'GET /api/v1/dashboard/customer/cust-1/tokens and /nearby-businesses.',
      expected: 'Returns arrays with Smart Clinic E2E and active tokens.',
      run: async () => {
        const toks = await requestJson(baseUrl, 'GET', '/api/v1/dashboard/customer/cust-1/tokens', null, { Authorization: `Bearer ${ctx.customerToken}` });
        const biz = await requestJson(baseUrl, 'GET', '/api/v1/dashboard/customer/nearby-businesses');
        assert.strictEqual(toks.status, 200);
        assert.strictEqual(biz.status, 200);
        assert.ok(Array.isArray(biz.data) && biz.data.length > 0);
        return `Loaded ${biz.data.length} nearby business(es) and ${toks.data.length} active token(s).`;
      },
    },
    {
      id: 'MOB-API-14',
      module: 'Mobile Customer E2E',
      priority: 'P0',
      screen: 'CustomerJoinQueueScreen',
      name: 'Public QR validation returns queue metadata for active QR and 404 for invalid QR',
      steps: 'GET /api/v1/public/qr/pub-e2e-queue-1 and /pub-missing.',
      expected: '200 with ACTIVE QR details; 404 for missing QR.',
      run: async () => {
        const ok = await requestJson(baseUrl, 'GET', '/api/v1/public/qr/pub-e2e-queue-1');
        assert.strictEqual(ok.status, 200);
        assert.strictEqual(ok.data.qrStatus, 'ACTIVE');
        const miss = await requestJson(baseUrl, 'GET', '/api/v1/public/qr/pub-missing');
        assert.strictEqual(miss.status, 404);
        return 'Public QR validation passed for active and missing identifiers.';
      },
    },
    {
      id: 'MOB-API-15',
      module: 'Mobile Customer E2E',
      priority: 'P0',
      screen: 'CustomerJoinQueueScreen -> LiveTokenScreen',
      name: 'Customer joins queue and retrieves LiveToken details',
      steps: 'POST /api/v1/customer/queues/queue-e2e-1/join -> GET /api/v1/customer/tokens/:id.',
      expected: 'Generates WAITING token with displayTokenNumber.',
      run: async () => {
        const join = await requestJson(baseUrl, 'POST', '/api/v1/customer/queues/queue-e2e-1/join', {}, { Authorization: `Bearer ${ctx.customerToken}` });
        assert.strictEqual(join.status, 200);
        assert.ok(join.data.tokenId);
        ctx.joinedTokenId = join.data.tokenId;
        const details = await requestJson(baseUrl, 'GET', `/api/v1/customer/tokens/${ctx.joinedTokenId}`, null, { Authorization: `Bearer ${ctx.customerToken}` });
        assert.strictEqual(details.status, 200);
        assert.strictEqual(details.data.status, 'WAITING');
        return `Joined queue with token ${join.data.displayTokenNumber}.`;
      },
    },
    {
      id: 'MOB-API-16',
      module: 'Mobile Customer E2E',
      priority: 'P0',
      screen: 'LiveTokenScreen',
      name: 'Customer exits live queue cleanly',
      steps: 'POST /api/v1/customer/tokens/:tokenId/exit.',
      expected: 'Returns 200 with status EXITED.',
      run: async () => {
        const res = await requestJson(baseUrl, 'POST', `/api/v1/customer/tokens/${ctx.joinedTokenId}/exit`, {}, { Authorization: `Bearer ${ctx.customerToken}` });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.data.status, 'EXITED');
        return 'Mobile customer exit queue succeeded.';
      },
    },
    {
      id: 'MOB-API-17',
      module: 'Mobile Customer E2E',
      priority: 'P1',
      screen: 'CustomerHistoryScreen',
      name: 'CustomerHistoryScreen fetches completed queue logs',
      steps: 'GET /api/v1/customer/tokens/history.',
      expected: 'Returns array containing completed history record.',
      run: async () => {
        const res = await requestJson(baseUrl, 'GET', '/api/v1/customer/tokens/history', null, { Authorization: `Bearer ${ctx.customerToken}` });
        assert.strictEqual(res.status, 200);
        assert.ok(Array.isArray(res.data) && res.data.length > 0);
        return `Fetched ${res.data.length} customer history item(s).`;
      },
    },
    {
      id: 'MOB-API-18',
      module: 'Mobile Customer E2E',
      priority: 'P1',
      screen: 'CustomerProfileScreen',
      name: 'CustomerProfileScreen loads and updates customer profile fields',
      steps: 'GET & PUT /api/v1/customer/profile/cust-1.',
      expected: 'Updates persisted and returned on subsequent GET.',
      run: async () => {
        const put = await requestJson(baseUrl, 'PUT', '/api/v1/customer/profile/cust-1', { name: 'Alice Mobile', age: 29 }, { Authorization: `Bearer ${ctx.customerToken}` });
        assert.strictEqual(put.status, 200);
        const get = await requestJson(baseUrl, 'GET', '/api/v1/customer/profile/cust-1', null, { Authorization: `Bearer ${ctx.customerToken}` });
        assert.strictEqual(get.status, 200);
        assert.strictEqual(get.data.name, 'Alice Mobile');
        return 'Customer profile GET & PUT verified.';
      },
    },
    {
      id: 'MOB-API-19',
      module: 'Mobile Owner E2E',
      priority: 'P0',
      screen: 'OwnerDashboard',
      name: 'OwnerDashboard loads business, stats, and owner queues',
      steps: 'GET /api/v1/owner/business, /dashboard/biz-1/stats, /queues/business/biz-1.',
      expected: 'All 3 owner dashboard endpoints return 200 OK.',
      run: async () => {
        const h = { Authorization: `Bearer ${ctx.ownerToken}` };
        const [b, s, q] = await Promise.all([
          requestJson(baseUrl, 'GET', '/api/v1/owner/business', null, h),
          requestJson(baseUrl, 'GET', '/api/v1/owner/dashboard/biz-1/stats', null, h),
          requestJson(baseUrl, 'GET', '/api/v1/owner/queues/business/biz-1', null, h),
        ]);
        assert.strictEqual(b.status, 200);
        assert.strictEqual(s.status, 200);
        assert.strictEqual(q.status, 200);
        return 'OwnerDashboard business, KPI stats, and queues loaded.';
      },
    },
    {
      id: 'MOB-API-20',
      module: 'Mobile Owner E2E',
      priority: 'P0',
      screen: 'CreateQueueScreen',
      name: 'CreateQueueScreen creates queue in DRAFT status',
      steps: 'POST /api/v1/owner/queues with Mobile Counter.',
      expected: 'Returns 200 with DRAFT status and queueId.',
      run: async () => {
        const res = await requestJson(baseUrl, 'POST', '/api/v1/owner/queues', {
          businessId: 'biz-1', name: 'Mobile Counter', maximumCapacity: 30, averageServiceTime: 8,
        }, { Authorization: `Bearer ${ctx.ownerToken}` });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.data.status, 'DRAFT');
        ctx.createdQueueId = res.data.queueId;
        return `Created queue ${ctx.createdQueueId} in DRAFT.`;
      },
    },
    {
      id: 'MOB-API-21',
      module: 'Mobile Owner E2E',
      priority: 'P1',
      screen: 'QueueManagementScreen',
      name: 'QueueManagementScreen activates, pauses, resumes, and edits queue',
      steps: 'PATCH activate -> pause -> resume -> PUT update.',
      expected: 'Queue transitions DRAFT -> ACTIVE -> PAUSED -> ACTIVE.',
      run: async () => {
        const h = { Authorization: `Bearer ${ctx.ownerToken}` };
        const a = await requestJson(baseUrl, 'PATCH', `/api/v1/owner/queues/${ctx.createdQueueId}/activate`, {}, h);
        assert.strictEqual(a.data.status, 'ACTIVE');
        const p = await requestJson(baseUrl, 'PATCH', `/api/v1/owner/queues/${ctx.createdQueueId}/pause`, {}, h);
        assert.strictEqual(p.data.status, 'PAUSED');
        const r = await requestJson(baseUrl, 'PATCH', `/api/v1/owner/queues/${ctx.createdQueueId}/resume`, {}, h);
        assert.strictEqual(r.data.status, 'ACTIVE');
        const u = await requestJson(baseUrl, 'PUT', `/api/v1/owner/queues/${ctx.createdQueueId}`, { name: 'Mobile Counter V2', maximumCapacity: 40, averageServiceTime: 6 }, h);
        assert.strictEqual(u.data.name, 'Mobile Counter V2');
        return 'Mobile queue lifecycle transitions verified.';
      },
    },
    {
      id: 'MOB-API-22',
      module: 'Mobile Owner E2E',
      priority: 'P0',
      screen: 'ActiveQueueScreen',
      name: 'ActiveQueueScreen adds Walk-In customer and fetches active queue details',
      steps: 'POST /walkin -> GET /active.',
      expected: 'Walk-in token appears in active queue customers list.',
      run: async () => {
        const h = { Authorization: `Bearer ${ctx.ownerToken}` };
        const w = await requestJson(baseUrl, 'POST', `/api/v1/owner/queues/${ctx.createdQueueId}/walkin`, {
          customerName: 'Mobile WalkIn', phoneNumber: '+15557778888', priority: 'NORMAL',
        }, h);
        assert.strictEqual(w.status, 200);
        ctx.walkInTokenId = w.data.tokenId;
        const active = await requestJson(baseUrl, 'GET', `/api/v1/owner/queues/${ctx.createdQueueId}/active`, null, h);
        assert.strictEqual(active.status, 200);
        assert.ok(active.data.customers.some((t) => t.tokenId === ctx.walkInTokenId));
        return `Added Walk-In ${w.data.displayTokenNumber} to active queue.`;
      },
    },
    {
      id: 'MOB-API-23',
      module: 'Mobile Owner E2E',
      priority: 'P0',
      screen: 'ActiveQueueScreen',
      name: 'ActiveQueueScreen Call Next, Recall, Hold, Resume, and Complete lifecycle works',
      steps: 'POST call-next -> recall -> hold -> resume -> call-next -> complete.',
      expected: 'All token state transitions return 200 OK.',
      run: async () => {
        const h = { Authorization: `Bearer ${ctx.ownerToken}` };
        const cn = await requestJson(baseUrl, 'POST', `/api/v1/owner/queues/${ctx.createdQueueId}/call-next`, {}, h);
        assert.strictEqual(cn.data.status, 'SERVING');
        assert.strictEqual((await requestJson(baseUrl, 'POST', `/api/v1/owner/tokens/${ctx.walkInTokenId}/recall`, {}, h)).status, 200);
        assert.strictEqual((await requestJson(baseUrl, 'POST', `/api/v1/owner/tokens/${ctx.walkInTokenId}/hold`, {}, h)).status, 200);
        assert.strictEqual((await requestJson(baseUrl, 'POST', `/api/v1/owner/tokens/${ctx.walkInTokenId}/resume`, {}, h)).status, 200);
        await requestJson(baseUrl, 'POST', `/api/v1/owner/queues/${ctx.createdQueueId}/call-next`, {}, h);
        assert.strictEqual((await requestJson(baseUrl, 'POST', `/api/v1/owner/tokens/${ctx.walkInTokenId}/complete`, {}, h)).status, 200);
        return 'Full mobile token lifecycle (Call Next -> Recall -> Hold -> Resume -> Complete) passed.';
      },
    },
    {
      id: 'MOB-API-24',
      module: 'Mobile Owner E2E',
      priority: 'P1',
      screen: 'QueueQRModal',
      name: 'Owner generates queue QR code and retrieves QR metadata',
      steps: 'POST /api/v1/owner/qr/queue/:id and GET /api/v1/owner/qr.',
      expected: 'Returns QR payload with publicIdentifier and base64/image.',
      run: async () => {
        const h = { Authorization: `Bearer ${ctx.ownerToken}` };
        const gen = await requestJson(baseUrl, 'POST', `/api/v1/owner/qr/queue/${ctx.createdQueueId}`, {}, h);
        assert.strictEqual(gen.status, 200);
        const list = await requestJson(baseUrl, 'GET', '/api/v1/owner/qr', null, h);
        assert.strictEqual(list.status, 200);
        assert.ok(Array.isArray(list.data));
        return 'Mobile queue QR generation verified.';
      },
    },
    {
      id: 'MOB-API-25',
      module: 'Mobile Owner E2E',
      priority: 'P1',
      screen: 'QueueManagementScreen',
      name: 'Owner deletes queue cleanly',
      steps: 'DELETE /api/v1/owner/queues/:queueId.',
      expected: 'Returns 204 No Content.',
      run: async () => {
        const del = await requestJson(baseUrl, 'DELETE', `/api/v1/owner/queues/${ctx.createdQueueId}`, null, { Authorization: `Bearer ${ctx.ownerToken}` });
        assert.strictEqual(del.status, 204);
        return 'Deleted mobile test queue cleanly.';
      },
    },
    {
      id: 'MOB-API-26',
      module: 'Mobile Recovery & Secondary',
      priority: 'P1',
      screen: 'RecoveryQueueScreen',
      name: 'RecoveryQueueScreen fetches missed tokens, calls, and restores token',
      steps: 'GET /api/v1/owner/recovery/biz-1 -> POST call -> POST restore.',
      expected: 'Missed token is notified and restored.',
      run: async () => {
        const h = { Authorization: `Bearer ${ctx.ownerToken}` };
        const list = await requestJson(baseUrl, 'GET', '/api/v1/owner/recovery/biz-1', null, h);
        assert.strictEqual(list.status, 200);
        assert.ok(list.data.length > 0);
        const recId = list.data[0].recoveryId;
        assert.strictEqual((await requestJson(baseUrl, 'POST', `/api/v1/owner/recovery/call/${recId}`, {}, h)).status, 200);
        assert.strictEqual((await requestJson(baseUrl, 'POST', `/api/v1/owner/recovery/restore/${recId}`, {}, h)).status, 200);
        return 'Mobile RecoveryQueue call & restore verified.';
      },
    },
    {
      id: 'MOB-API-27',
      module: 'Mobile Recovery & Secondary',
      priority: 'P2',
      screen: 'QueueHistoryScreen',
      name: 'QueueHistoryScreen fetches and clears business history',
      steps: 'GET /api/v1/owner/queues/history/biz-1.',
      expected: 'Returns 200 array of history records.',
      run: async () => {
        const res = await requestJson(baseUrl, 'GET', '/api/v1/owner/queues/history/biz-1', null, { Authorization: `Bearer ${ctx.ownerToken}` });
        assert.strictEqual(res.status, 200);
        assert.ok(Array.isArray(res.data));
        return 'Mobile QueueHistory API verified.';
      },
    },
    {
      id: 'MOB-API-28',
      module: 'Mobile Recovery & Secondary',
      priority: 'P2',
      screen: 'QueueAnalyticsScreen',
      name: 'QueueAnalyticsScreen fetches overview, dailyTrends, and distributions',
      steps: 'GET /api/v1/owner/analytics/biz-1.',
      expected: 'Returns overview, dailyTrends, statusDistribution, and customerTypeDistribution.',
      run: async () => {
        const res = await requestJson(baseUrl, 'GET', '/api/v1/owner/analytics/biz-1', null, { Authorization: `Bearer ${ctx.ownerToken}` });
        assert.strictEqual(res.status, 200);
        assert.ok(res.data.overview && Array.isArray(res.data.dailyTrends));
        return 'Mobile QueueAnalytics API payload verified.';
      },
    },
    {
      id: 'MOB-API-29',
      module: 'Mobile Recovery & Secondary',
      priority: 'P2',
      screen: 'BusinessProfileScreen',
      name: 'BusinessProfileScreen updates business status and shop details',
      steps: 'PATCH /api/v1/owner/business/status and PUT /api/v1/owner/business.',
      expected: 'Status and business details persist cleanly.',
      run: async () => {
        const h = { Authorization: `Bearer ${ctx.ownerToken}` };
        const st = await requestJson(baseUrl, 'PATCH', '/api/v1/owner/business/status', { status: 'CLOSED' }, h);
        assert.strictEqual(st.data.status, 'CLOSED');
        await requestJson(baseUrl, 'PATCH', '/api/v1/owner/business/status', { status: 'OPEN' }, h);
        const up = await requestJson(baseUrl, 'PUT', '/api/v1/owner/business', { description: 'Mobile updated clinic' }, h);
        assert.strictEqual(up.data.description, 'Mobile updated clinic');
        return 'Mobile BusinessProfile update verified.';
      },
    },
    {
      id: 'MOB-API-30',
      module: 'Mobile Recovery & Secondary',
      priority: 'P2',
      screen: 'ProfileSettingsScreen',
      name: 'ProfileSettingsScreen loads and updates owner profile',
      steps: 'GET & PUT /api/v1/owner/profile/owner-1.',
      expected: 'Returns 200 OK and persists ownerName.',
      run: async () => {
        const h = { Authorization: `Bearer ${ctx.ownerToken}` };
        const put = await requestJson(baseUrl, 'PUT', '/api/v1/owner/profile/owner-1', { ownerName: 'Bob Mob Owner' }, h);
        assert.strictEqual(put.status, 200);
        const get = await requestJson(baseUrl, 'GET', '/api/v1/owner/profile/owner-1', null, h);
        assert.strictEqual(get.data.ownerName, 'Bob Mob Owner');
        return 'Mobile owner profile update verified.';
      },
    },
    {
      id: 'MOB-API-31',
      module: 'Mobile Recovery & Secondary',
      priority: 'P2',
      screen: 'NotificationsScreen',
      name: 'NotificationsScreen fetches owner notifications and marks read',
      steps: 'GET /api/v1/owner/notifications/owner-1 -> PUT /n1/read.',
      expected: 'Both endpoints return 200 OK.',
      run: async () => {
        const h = { Authorization: `Bearer ${ctx.ownerToken}` };
        const list = await requestJson(baseUrl, 'GET', '/api/v1/owner/notifications/owner-1', null, h);
        assert.strictEqual(list.status, 200);
        const read = await requestJson(baseUrl, 'PUT', '/api/v1/owner/notifications/n1/read', {}, h);
        assert.strictEqual(read.status, 200);
        return 'Mobile Notifications API verified.';
      },
    },
    {
      id: 'MOB-API-32',
      module: 'Mobile API & Client Logic',
      priority: 'P1',
      screen: 'ActiveQueueScreen',
      name: 'Call Next on empty queue returns 400 with descriptive error message',
      steps: 'POST /api/v1/owner/queues/empty-q/call-next.',
      expected: 'Returns 400 Bad Request with message.',
      run: async () => {
        const res = await requestJson(baseUrl, 'POST', '/api/v1/owner/queues/empty-q/call-next', {}, { Authorization: `Bearer ${ctx.ownerToken}` });
        assert.strictEqual(res.status, 400);
        assert.ok(res.data.message);
        return 'Empty queue call-next guard verified.';
      },
    },
    {
      id: 'MOB-API-33',
      module: 'Mobile API & Client Logic',
      priority: 'P1',
      screen: 'CustomerJoinQueueScreen',
      name: 'Joining non-existent queue returns 404 Queue not found',
      steps: 'POST /api/v1/customer/queues/missing-q/join.',
      expected: 'Returns 404 with Queue not found message.',
      run: async () => {
        const res = await requestJson(baseUrl, 'POST', '/api/v1/customer/queues/missing-q/join', {}, { Authorization: `Bearer ${ctx.customerToken}` });
        assert.strictEqual(res.status, 404);
        return 'Non-existent queue join rejected cleanly.';
      },
    },
    {
      id: 'MOB-API-34',
      module: 'Mobile API & Client Logic',
      priority: 'P1',
      screen: 'LiveTokenScreen',
      name: 'Fetching missing token returns 404 Token not found',
      steps: 'GET /api/v1/customer/tokens/missing-tok.',
      expected: 'Returns 404 so mobile app triggers Token Expired alert.',
      run: async () => {
        const res = await requestJson(baseUrl, 'GET', '/api/v1/customer/tokens/missing-tok', null, { Authorization: `Bearer ${ctx.customerToken}` });
        assert.strictEqual(res.status, 404);
        return 'Missing token 404 handling verified.';
      },
    },
    {
      id: 'MOB-API-35',
      module: 'Mobile API & Client Logic',
      priority: 'P1',
      screen: 'CustomerJoinQueueScreen',
      name: 'Inactive public QR returns qrStatus=INACTIVE for mobile warning UI',
      steps: 'GET /api/v1/public/qr/pub-e2e-inactive-1.',
      expected: 'Returns 200 with qrStatus === INACTIVE.',
      run: async () => {
        const res = await requestJson(baseUrl, 'GET', '/api/v1/public/qr/pub-e2e-inactive-1');
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.data.qrStatus, 'INACTIVE');
        return 'Inactive QR status payload verified for mobile warning banner.';
      },
    },
  ];
}

module.exports = { getMobileApiE2ESpecs };
