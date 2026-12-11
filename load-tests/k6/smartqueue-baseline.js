import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

// Grafana k6 Baseline Load Test: 300 Virtual Users for 1 Minute
export const options = {
  vus: 300,
  duration: '1m',
  thresholds: {
    http_req_duration: ['p(95)<800', 'avg<300'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.TARGET_URL || 'http://localhost:8080';
const PUBLIC_QR_ID = __ENV.TEST_PUBLIC_QR_ID || 'pub-e2e-queue-1';
const CUSTOMER_ID = __ENV.TEST_CUSTOMER_ID || 'cust-1';

const discoveryLatency = new Trend('nearby_businesses_ms');
const errorRate = new Rate('errors');

export default function () {
  const roll = Math.random();

  if (roll < 0.50) {
    const res = http.get(`${BASE_URL}/api/v1/dashboard/customer/nearby-businesses`);
    discoveryLatency.add(res.timings.duration);
    const ok = check(res, { 'nearby-businesses 200': (r) => r.status === 200 });
    errorRate.add(!ok);
  } else if (roll < 0.75) {
    const res = http.get(`${BASE_URL}/api/v1/public/qr/${PUBLIC_QR_ID}`);
    const ok = check(res, { 'public-qr 200/404': (r) => r.status === 200 || r.status === 404 });
    errorRate.add(!ok);
  } else if (roll < 0.90) {
    const headers = __ENV.CUSTOMER_JWT ? { Authorization: `Bearer ${__ENV.CUSTOMER_JWT}` } : {};
    const res = http.get(`${BASE_URL}/api/v1/dashboard/customer/${CUSTOMER_ID}/tokens`, { headers });
    const ok = check(res, { 'customer-tokens status': (r) => r.status === 200 || r.status === 401 });
    errorRate.add(!ok);
  } else {
    const payload = JSON.stringify({
      email: __ENV.TEST_CUSTOMER_EMAIL || 'customer.e2e@smartqueue.test',
      password: __ENV.TEST_CUSTOMER_PASSWORD || 'Password@123',
    });
    const res = http.post(`${BASE_URL}/api/v1/auth/customer/login`, payload, {
      headers: { 'Content-Type': 'application/json' },
    });
    const ok = check(res, { 'login responded': (r) => r.status === 200 || r.status === 401 });
    errorRate.add(!ok);
  }

  sleep(0.1);
}
