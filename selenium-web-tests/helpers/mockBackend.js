const http = require('http');
const fs = require('fs');
const path = require('path');

/**
 * Self-contained Mock SmartQueue Backend + Static Frontend SPA Server (for --local verification)
 * Mirrors the exact REST contracts in backend/src/main/java/com/smartqueue/controller/**
 */
function startLocalTestServers({ frontendDistDir }) {
  const state = {
    otpStore: new Map(),
    customers: [
      {
        id: 'cust-1',
        name: 'Alice Customer',
        username: 'alice_c',
        email: 'customer.e2e@smartqueue.test',
        password: 'Password@123',
        gender: 'FEMALE',
        age: 28,
        phoneNumber: '+15550001111',
        accessibilityNeeds: '',
        role: 'ROLE_CUSTOMER',
      },
    ],
    owners: [
      {
        id: 'owner-1',
        ownerName: 'Bob Owner',
        email: 'owner.e2e@smartqueue.test',
        password: 'Password@123',
        phoneNumber: '+15550002222',
        businessId: 'biz-1',
        businessName: 'Smart Clinic E2E',
        role: 'ROLE_BUSINESS_OWNER',
      },
    ],
    businesses: [
      {
        id: 'biz-1',
        businessId: 'SQ-BUS-1001',
        ownerId: 'owner-1',
        businessName: 'Smart Clinic E2E',
        businessCategory: 'Hospital / Clinic',
        description: 'Automated test clinic',
        businessEmail: 'owner.e2e@smartqueue.test',
        businessPhone: '+15550002222',
        status: 'OPEN',
        address: { street: '100 Main St', city: 'Austin', state: 'TX', pincode: '78701', country: 'USA' },
        timings: { openingTime: '09:00', closingTime: '18:00', workingDays: ['Monday', 'Tuesday', 'Wednesday'] },
        maximumQueueCapacity: 50,
        defaultServiceTime: 10,
      },
    ],
    queues: [
      {
        id: 'q-mongo-1',
        queueId: 'queue-e2e-1',
        businessId: 'biz-1',
        ownerId: 'owner-1',
        name: 'General Checkup',
        description: 'Primary consultation line',
        status: 'ACTIVE',
        maximumCapacity: 25,
        averageServiceTime: 10,
        startTime: '09:00',
        endTime: '17:00',
        priorityEnabled: false,
        instructions: 'Please keep token handy',
        customersWaiting: 1,
        estimatedWaitingTime: 10,
      },
    ],
    tokens: [
      {
        id: 'tok-mongo-1',
        tokenId: 'token-e2e-1',
        displayTokenNumber: 'GEN-001',
        businessId: 'biz-1',
        businessName: 'Smart Clinic E2E',
        queueId: 'queue-e2e-1',
        queueName: 'General Checkup',
        customerId: 'cust-1',
        customerName: 'Alice Customer',
        customerPhone: '+15550001111',
        customerType: 'ONLINE',
        status: 'WAITING',
        position: 1,
        estimatedWaitingTime: 10,
        joinedAt: new Date().toISOString(),
      },
    ],
    recoveryTokens: [
      {
        recoveryId: 'rec-e2e-1',
        queueId: 'queue-e2e-1',
        customerName: 'Late Larry',
        customerPhone: '+15550009999',
        originalTokenNumber: 'GEN-000',
        missedTime: '6 mins ago',
        reason: 'Missed turn',
        status: 'PENDING',
      },
    ],
    qrCodes: [
      {
        qrId: 'qr-e2e-1',
        publicIdentifier: 'pub-e2e-queue-1',
        businessId: 'biz-1',
        businessName: 'Smart Clinic E2E',
        queueId: 'queue-e2e-1',
        queueName: 'General Checkup',
        businessStatus: 'OPEN',
        qrStatus: 'ACTIVE',
        estimatedWaitingTime: 10,
        currentWaitingCount: 1,
        type: 'QUEUE',
      },
      {
        qrId: 'qr-e2e-inactive',
        publicIdentifier: 'pub-e2e-inactive-1',
        businessId: 'biz-1',
        businessName: 'Smart Clinic E2E',
        queueId: 'queue-e2e-1',
        queueName: 'General Checkup',
        businessStatus: 'OPEN',
        qrStatus: 'INACTIVE',
        estimatedWaitingTime: 10,
        currentWaitingCount: 1,
        type: 'QUEUE',
      },
    ],
    history: [
      {
        id: 'hist-1',
        businessId: 'biz-1',
        customerId: 'cust-1',
        customerName: 'Alice Customer',
        businessName: 'Smart Clinic E2E',
        queueName: 'General Checkup',
        tokenNumber: 1,
        status: 'COMPLETED',
        waitingTimeMinutes: 8,
        completionTime: new Date().toISOString(),
      },
    ],
    notifications: [
      { id: 'n1', type: 'CUSTOMER_JOINED', title: 'New Customer', message: 'Alice joined General Checkup', isRead: false, createdAt: '5 mins ago' },
    ],
  };

  const readJson = (req) =>
    new Promise((resolve) => {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        try {
          resolve(body ? JSON.parse(body) : {});
        } catch {
          resolve({});
        }
      });
    });

  const sendJson = (res, status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };

  const mimeTypes = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.json': 'application/json',
  };

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url, 'http://127.0.0.1');
    const p = urlObj.pathname;
    const m = req.method;

    // SockJS /info stub so STOMP client connects quietly without 404 console spam
    if (p.startsWith('/ws/info')) {
      return sendJson(res, 200, { websocket: false, origins: ['*:*'], cookie_needed: false, entropy: 123456 });
    }
    if (p.startsWith('/ws')) {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      return res.end('o\n');
    }

    // AUTH
    if ((p === '/api/v1/auth/send-otp' || p === '/api/shop-owners/send-otp') && m === 'POST') {
      const b = await readJson(req);
      if (!b.email || !b.email.includes('@')) return sendJson(res, 400, { message: 'Invalid email format' });
      state.otpStore.set(b.email, { otp: '123456', verified: false });
      return sendJson(res, 200, { message: 'OTP sent successfully to your email.' });
    }
    if ((p === '/api/v1/auth/verify-otp' || p === '/api/shop-owners/verify-otp') && m === 'POST') {
      const b = await readJson(req);
      const entry = state.otpStore.get(b.email);
      if (!entry || entry.otp !== b.otp) return sendJson(res, 400, { message: 'Invalid OTP' });
      entry.verified = true;
      return sendJson(res, 200, { message: 'OTP verified successfully.' });
    }
    if (p === '/api/v1/auth/customer/register' && m === 'POST') {
      const b = await readJson(req);
      if (b.password !== b.confirmPassword) return sendJson(res, 400, { message: 'Passwords do not match' });
      const newCust = { id: `cust-${Date.now()}`, ...b, role: 'ROLE_CUSTOMER' };
      state.customers.push(newCust);
      return sendJson(res, 200, { message: 'Customer registered successfully.' });
    }
    if ((p === '/api/v1/auth/owner/register' || p === '/api/shop-owners/register') && m === 'POST') {
      const b = await readJson(req);
      if (b.password !== b.confirmPassword) return sendJson(res, 400, { message: 'Passwords do not match' });
      const ownerId = `owner-${Date.now()}`;
      const bizId = `biz-${Date.now()}`;
      state.owners.push({
        id: ownerId,
        ownerName: b.ownerName,
        email: b.email,
        password: b.password,
        businessId: bizId,
        businessName: b.businessName || b.shopName,
        role: 'ROLE_BUSINESS_OWNER',
      });
      state.businesses.push({
        id: bizId,
        businessId: `SQ-BUS-${Date.now()}`,
        ownerId,
        businessName: b.businessName || b.shopName,
        businessCategory: b.businessCategory || b.shopCategory || 'Retail Shop',
        status: 'OPEN',
        address: { street: b.businessAddress || b.textAddress || 'Main St' },
      });
      return sendJson(res, 200, { message: 'Business Owner registered successfully.' });
    }
    if (p === '/api/v1/auth/customer/login' && m === 'POST') {
      const b = await readJson(req);
      const user = state.customers.find((c) => c.email === b.email && c.password === b.password);
      if (!user) return sendJson(res, 401, { message: 'Invalid email or password.' });
      return sendJson(res, 200, {
        accessToken: `mock-customer-jwt-${user.id}`,
        refreshToken: 'mock-refresh',
        userId: user.id,
        email: user.email,
        role: 'ROLE_CUSTOMER',
      });
    }
    if (p === '/api/v1/auth/owner/login' && m === 'POST') {
      const b = await readJson(req);
      const user = state.owners.find((o) => o.email === b.email && o.password === b.password);
      if (!user) return sendJson(res, 401, { message: 'Invalid email or password.' });
      return sendJson(res, 200, {
        accessToken: `mock-owner-jwt-${user.id}`,
        refreshToken: 'mock-refresh',
        userId: user.id,
        email: user.email,
        role: 'ROLE_BUSINESS_OWNER',
      });
    }

    // CUSTOMER DASHBOARD & TOKENS & PROFILE
    if (p.match(/^\/api\/v1\/dashboard\/customer\/[^/]+\/tokens$/) && m === 'GET') {
      return sendJson(res, 200, state.tokens.filter((t) => ['WAITING', 'HOLD', 'CALLED', 'SERVING', 'RECOVERY'].includes(t.status)));
    }
    if (p === '/api/v1/dashboard/customer/nearby-businesses' && m === 'GET') {
      return sendJson(res, 200, state.businesses.map((b) => ({
        businessId: b.id,
        businessName: b.businessName,
        name: b.businessName,
        category: b.businessCategory,
        status: b.status,
        address: b.address?.street || 'Austin, TX',
        queues: state.queues.filter((q) => q.businessId === b.id),
      })));
    }
    if (p === '/api/v1/customer/tokens/active' && m === 'GET') {
      return sendJson(res, 200, state.tokens.filter((t) => ['WAITING', 'HOLD', 'CALLED', 'SERVING'].includes(t.status)));
    }
    if (p === '/api/v1/customer/tokens/history' && m === 'GET') {
      return sendJson(res, 200, state.history);
    }
    if (p.match(/^\/api\/v1\/customer\/tokens\/[^/]+$/) && m === 'GET') {
      const tokenId = p.split('/').pop();
      const tok = state.tokens.find((t) => t.tokenId === tokenId);
      if (!tok) return sendJson(res, 404, { message: 'Token not found' });
      return sendJson(res, 200, tok);
    }
    if (p.match(/^\/api\/v1\/customer\/tokens\/[^/]+\/exit$/) && m === 'POST') {
      const tokenId = p.split('/')[5];
      const tok = state.tokens.find((t) => t.tokenId === tokenId);
      if (!tok) return sendJson(res, 404, { message: 'Token not found' });
      tok.status = 'EXITED';
      return sendJson(res, 200, tok);
    }
    if (p.match(/^\/api\/v1\/customer\/queues\/[^/]+\/join$/) && m === 'POST') {
      const queueId = p.split('/')[5];
      const q = state.queues.find((x) => x.queueId === queueId || x.id === queueId);
      if (!q) return sendJson(res, 404, { message: 'Queue not found' });
      const tok = {
        id: `tok-mongo-${Date.now()}`,
        tokenId: `token-${Date.now()}`,
        displayTokenNumber: `GEN-00${state.tokens.length + 1}`,
        businessId: q.businessId,
        businessName: 'Smart Clinic E2E',
        queueId: q.queueId,
        queueName: q.name,
        customerId: 'cust-1',
        customerName: 'Alice Customer',
        customerType: 'ONLINE',
        status: 'WAITING',
        position: state.tokens.filter((t) => t.queueId === q.queueId && t.status === 'WAITING').length + 1,
        estimatedWaitingTime: q.averageServiceTime || 10,
        joinedAt: new Date().toISOString(),
      };
      state.tokens.push(tok);
      return sendJson(res, 200, tok);
    }
    if (p.startsWith('/api/v1/customer/profile/') && m === 'GET') {
      return sendJson(res, 200, state.customers[0]);
    }
    if (p.startsWith('/api/v1/customer/profile/') && m === 'PUT') {
      const b = await readJson(req);
      Object.assign(state.customers[0], b);
      return sendJson(res, 200, { message: 'Updated' });
    }

    // PUBLIC QR
    if (p.startsWith('/api/v1/public/qr/') && m === 'GET') {
      const pubId = p.split('/').pop();
      const qr = state.qrCodes.find((q) => q.publicIdentifier === pubId);
      if (!qr) return sendJson(res, 404, { message: 'QR not found' });
      return sendJson(res, 200, qr);
    }

    // OWNER PROFILE, BUSINESS, DASHBOARD
    if (p.startsWith('/api/v1/owner/profile/') && m === 'GET') {
      return sendJson(res, 200, state.owners[0]);
    }
    if (p.startsWith('/api/v1/owner/profile/') && m === 'PUT') {
      const b = await readJson(req);
      Object.assign(state.owners[0], b);
      return sendJson(res, 200, { message: 'Profile updated' });
    }
    if (p === '/api/v1/owner/business' && m === 'GET') {
      return sendJson(res, 200, state.businesses[0]);
    }
    if (p === '/api/v1/owner/business' && m === 'POST') {
      const b = await readJson(req);
      return sendJson(res, 200, { ...state.businesses[0], ...b });
    }
    if (p === '/api/v1/owner/business' && m === 'PUT') {
      const b = await readJson(req);
      Object.assign(state.businesses[0], b);
      return sendJson(res, 200, state.businesses[0]);
    }
    if (p === '/api/v1/owner/business/status' && m === 'PATCH') {
      const b = await readJson(req);
      state.businesses[0].status = b.status || 'OPEN';
      return sendJson(res, 200, state.businesses[0]);
    }
    if (p.match(/^\/api\/v1\/owner\/dashboard\/[^/]+\/stats$/) && m === 'GET') {
      return sendJson(res, 200, {
        activeQueuesCount: state.queues.filter((q) => q.status === 'ACTIVE').length,
        customersWaiting: state.tokens.filter((t) => t.status === 'WAITING').length,
        completedToday: state.history.length,
        averageWaitingTime: 10,
        lateArrivals: state.recoveryTokens.length,
        recoveryQueueCount: state.recoveryTokens.length,
      });
    }

    // OWNER QUEUES & TOKENS
    if (p.startsWith('/api/v1/owner/queues/business/') && m === 'GET') {
      return sendJson(res, 200, state.queues);
    }
    if (p === '/api/v1/owner/queues' && m === 'POST') {
      const b = await readJson(req);
      const q = {
        id: `q-mongo-${Date.now()}`,
        queueId: `queue-${Date.now()}`,
        businessId: b.businessId || 'biz-1',
        ownerId: 'owner-1',
        name: b.name,
        description: b.description || '',
        status: 'DRAFT',
        maximumCapacity: b.maximumCapacity || 50,
        averageServiceTime: b.averageServiceTime || 5,
        customersWaiting: 0,
        estimatedWaitingTime: 0,
      };
      state.queues.push(q);
      return sendJson(res, 200, q);
    }
    if (p.match(/^\/api\/v1\/owner\/queues\/[^/]+\/activate$/) && m === 'PATCH') {
      const qId = p.split('/')[5];
      const q = state.queues.find((x) => x.queueId === qId || x.id === qId);
      if (q) q.status = 'ACTIVE';
      return sendJson(res, 200, q || {});
    }
    if (p.match(/^\/api\/v1\/owner\/queues\/[^/]+\/pause$/) && m === 'PATCH') {
      const qId = p.split('/')[5];
      const q = state.queues.find((x) => x.queueId === qId || x.id === qId);
      if (q) q.status = 'PAUSED';
      return sendJson(res, 200, q || {});
    }
    if (p.match(/^\/api\/v1\/owner\/queues\/[^/]+\/resume$/) && m === 'PATCH') {
      const qId = p.split('/')[5];
      const q = state.queues.find((x) => x.queueId === qId || x.id === qId);
      if (q) q.status = 'ACTIVE';
      return sendJson(res, 200, q || {});
    }
    if (p.match(/^\/api\/v1\/owner\/queues\/[^/]+\/close$/) && m === 'PATCH') {
      const qId = p.split('/')[5];
      const q = state.queues.find((x) => x.queueId === qId || x.id === qId);
      if (q) q.status = 'CLOSED';
      return sendJson(res, 200, q || {});
    }
    if (p.match(/^\/api\/v1\/owner\/queues\/[^/]+\/active$/) && m === 'GET') {
      const qId = p.split('/')[5];
      const q = state.queues.find((x) => x.queueId === qId || x.id === qId) || state.queues[0];
      const qTokens = state.tokens.filter((t) => t.queueId === q.queueId && ['WAITING', 'HOLD', 'SERVING', 'CALLED'].includes(t.status));
      const serving = qTokens.find((t) => t.status === 'SERVING') || null;
      return sendJson(res, 200, {
        queueId: q.queueId,
        queueName: q.name,
        status: q.status,
        customersWaiting: qTokens.filter((t) => t.status === 'WAITING' || t.status === 'HOLD').length,
        estimatedWaitingTime: 10,
        currentServingToken: serving,
        customers: qTokens,
      });
    }
    if (p.match(/^\/api\/v1\/owner\/queues\/[^/]+\/walkin$/) && m === 'POST') {
      const qId = p.split('/')[5];
      const b = await readJson(req);
      const tok = {
        id: `tok-mongo-${Date.now()}`,
        tokenId: `walkin-${Date.now()}`,
        displayTokenNumber: `WLK-00${state.tokens.length + 1}`,
        businessId: 'biz-1',
        queueId: qId,
        queueName: 'General Checkup',
        customerName: b.customerName,
        customerPhone: b.phoneNumber || '',
        customerType: 'WALK_IN',
        status: 'WAITING',
        position: state.tokens.filter((t) => t.queueId === qId && t.status === 'WAITING').length + 1,
        estimatedWaitingTime: 10,
        joinedAt: new Date().toISOString(),
      };
      state.tokens.push(tok);
      return sendJson(res, 200, tok);
    }
    if (p.match(/^\/api\/v1\/owner\/queues\/[^/]+\/call-next$/) && m === 'POST') {
      const qId = p.split('/')[5];
      const next = state.tokens.find((t) => t.queueId === qId && t.status === 'WAITING');
      if (!next) return sendJson(res, 400, { message: 'No customers waiting in the queue.' });
      next.status = 'SERVING';
      next.position = 0;
      return sendJson(res, 200, next);
    }
    if (p.match(/^\/api\/v1\/owner\/tokens\/[^/]+\/complete$/) && m === 'POST') {
      const tokenId = p.split('/')[5];
      const tok = state.tokens.find((t) => t.tokenId === tokenId);
      if (tok) tok.status = 'COMPLETED';
      return sendJson(res, 200, {});
    }
    if (p.match(/^\/api\/v1\/owner\/tokens\/[^/]+\/hold$/) && m === 'POST') {
      const tokenId = p.split('/')[5];
      const tok = state.tokens.find((t) => t.tokenId === tokenId);
      if (tok) tok.status = 'HOLD';
      return sendJson(res, 200, {});
    }
    if (p.match(/^\/api\/v1\/owner\/tokens\/[^/]+\/resume$/) && m === 'POST') {
      const tokenId = p.split('/')[5];
      const tok = state.tokens.find((t) => t.tokenId === tokenId);
      if (tok) tok.status = 'WAITING';
      return sendJson(res, 200, {});
    }
    if (p.match(/^\/api\/v1\/owner\/tokens\/[^/]+\/recall$/) && m === 'POST') {
      return sendJson(res, 200, {});
    }
    if (p.match(/^\/api\/v1\/owner\/tokens\/[^/]+\/skip$/) && m === 'POST') {
      const tokenId = p.split('/')[5];
      const tok = state.tokens.find((t) => t.tokenId === tokenId);
      if (tok) tok.status = 'SKIPPED';
      return sendJson(res, 200, {});
    }
    if (p.match(/^\/api\/v1\/owner\/tokens\/[^/]+\/cancel$/) && m === 'POST') {
      const tokenId = p.split('/')[5];
      const tok = state.tokens.find((t) => t.tokenId === tokenId);
      if (tok) tok.status = 'CANCELLED';
      return sendJson(res, 200, {});
    }
    if (p.match(/^\/api\/v1\/owner\/tokens\/[^/]+\/recovery$/) && m === 'POST') {
      const tokenId = p.split('/')[5];
      const tok = state.tokens.find((t) => t.tokenId === tokenId);
      if (tok) tok.status = 'RECOVERY';
      return sendJson(res, 200, {});
    }
    if (p.match(/^\/api\/v1\/owner\/queues\/[^/]+$/) && m === 'GET') {
      const qId = p.split('/').pop();
      const q = state.queues.find((x) => x.queueId === qId || x.id === qId) || state.queues[0];
      return sendJson(res, 200, q);
    }
    if (p.match(/^\/api\/v1\/owner\/queues\/[^/]+$/) && m === 'PUT') {
      const qId = p.split('/').pop();
      const b = await readJson(req);
      const q = state.queues.find((x) => x.queueId === qId || x.id === qId);
      if (q) Object.assign(q, b);
      return sendJson(res, 200, q || {});
    }
    if (p.match(/^\/api\/v1\/owner\/queues\/[^/]+$/) && m === 'DELETE') {
      const qId = p.split('/').pop();
      state.queues = state.queues.filter((x) => x.queueId !== qId && x.id !== qId);
      res.writeHead(204);
      return res.end();
    }

    // QR GENERATION
    if (p.startsWith('/api/v1/owner/qr/queue/') && m === 'POST') {
      return sendJson(res, 200, {
        ...state.qrCodes[0],
        qrCodeImageBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      });
    }
    if (p === '/api/v1/owner/qr' && m === 'GET') {
      return sendJson(res, 200, state.qrCodes);
    }

    // RECOVERY, HISTORY, ANALYTICS, NOTIFICATIONS, REPORTS
    if (p.startsWith('/api/v1/owner/recovery/restore/') && m === 'POST') {
      const recId = p.split('/').pop();
      state.recoveryTokens = state.recoveryTokens.filter((r) => r.recoveryId !== recId);
      return sendJson(res, 200, {});
    }
    if (p.startsWith('/api/v1/owner/recovery/call/') && m === 'POST') {
      return sendJson(res, 200, {});
    }
    if (p.startsWith('/api/v1/owner/recovery/move-to-bottom/') && m === 'POST') {
      const recId = p.split('/').pop();
      state.recoveryTokens = state.recoveryTokens.filter((r) => r.recoveryId !== recId);
      return sendJson(res, 200, {});
    }
    if (p.startsWith('/api/v1/owner/recovery/') && m === 'DELETE') {
      const recId = p.split('/').pop();
      state.recoveryTokens = state.recoveryTokens.filter((r) => r.recoveryId !== recId);
      return sendJson(res, 200, {});
    }
    if (p.startsWith('/api/v1/owner/recovery/') && m === 'GET') {
      return sendJson(res, 200, state.recoveryTokens);
    }
    if ((p.startsWith('/api/v1/owner/history/') || p.startsWith('/api/v1/owner/queues/history/')) && m === 'GET') {
      return sendJson(res, 200, state.history);
    }
    if (p.startsWith('/api/v1/owner/history/clear-all/') && m === 'POST') {
      state.history = [];
      return sendJson(res, 200, {});
    }
    if (p.startsWith('/api/v1/owner/queues/history/') && m === 'DELETE') {
      state.history = [];
      res.writeHead(204);
      return res.end();
    }
    if (p.startsWith('/api/v1/owner/analytics/') && m === 'GET') {
      return sendJson(res, 200, {
        overview: {
          totalCustomersServed: 42,
          averageWaitTimeMinutes: 11,
          walkInPercentage: 36,
          cancellationRate: 4.5,
        },
        dailyTrends: [
          { date: '2026-12-09', totalServed: 20, averageWaitTime: 10 },
          { date: '2026-12-10', totalServed: 22, averageWaitTime: 11 },
        ],
        statusDistribution: { COMPLETED: 40, CANCELLED: 2 },
        customerTypeDistribution: { ONLINE: 27, WALK_IN: 15 },
      });
    }
    if (p.startsWith('/api/v1/owner/notifications/') && m === 'GET') {
      return sendJson(res, 200, state.notifications);
    }
    if (p.startsWith('/api/v1/owner/notifications/') && m === 'PUT') {
      return sendJson(res, 200, {});
    }
    if (p.startsWith('/api/v1/owner/reports/') && m === 'GET') {
      return sendJson(res, 200, { totalServed: 42, cancelled: 2, averageWaitMinutes: 10 });
    }

    // Static SPA Serving (../frontend/dist)
    if (p.startsWith('/api/')) {
      return sendJson(res, 404, { message: `Mock endpoint not implemented: ${m} ${p}` });
    }

    let filePath = path.join(frontendDistDir, p === '/' ? 'index.html' : p);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(frontendDistDir, 'index.html');
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((res) => server.close(res)),
      });
    });
  });
}

module.exports = { startLocalTestServers };
