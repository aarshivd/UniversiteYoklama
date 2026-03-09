/**
 * k6 Load Test — Login Endpoint
 *
 * Senaryo: 10.000 eş zamanlı login isteği
 * Hedef:   P95 < 500ms, P99 < 2s, 0 HTTP 5xx
 *
 * Çalıştırma:
 *   k6 run --env BASE_URL=http://localhost:5000 load-tests/k6-login.js
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';

const loginDuration = new Trend('login_duration', true);
const errorRate = new Rate('login_errors');
const successCount = new Counter('login_success');

export const options = {
  stages: [
    { duration: '30s', target: 1000 },   // ramp up to 1k users
    { duration: '1m',  target: 5000 },   // ramp up to 5k users
    { duration: '2m',  target: 10000 },  // peak: 10k concurrent
    { duration: '30s', target: 0 },      // ramp down
  ],
  thresholds: {
    login_duration: ['p(95)<500', 'p(99)<2000'],
    login_errors: ['rate<0.01'],         // < 1% error rate
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

// Test users — use a range of student numbers to avoid DB contention
const TEST_USERS = Array.from({ length: 100 }, (_, i) => ({
  studentNumber: `2020${String(i + 1).padStart(6, '0')}`,
  password: 'Test1234!',
}));

export default function () {
  const user = TEST_USERS[Math.floor(Math.random() * TEST_USERS.length)];

  const payload = JSON.stringify({
    studentNumber: user.studentNumber,
    password: user.password,
  });

  const params = {
    headers: { 'Content-Type': 'application/json' },
    timeout: '5s',
  };

  const res = http.post(`${BASE_URL}/api/auth/login`, payload, params);

  loginDuration.add(res.timings.duration);

  const ok = check(res, {
    'status is 200': (r) => r.status === 200,
    'has access token': (r) => {
      try {
        return JSON.parse(r.body)?.data?.accessToken?.length > 0;
      } catch {
        return false;
      }
    },
    'no 5xx error': (r) => r.status < 500,
  });

  if (ok) {
    successCount.add(1);
  } else {
    errorRate.add(1);
  }

  sleep(Math.random() * 0.5); // 0–500ms think time
}
