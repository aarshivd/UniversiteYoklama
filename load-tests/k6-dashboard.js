/**
 * k6 Load Test — Admin Dashboard
 *
 * Senaryo: 100 admin eş zamanlı dashboard yüklemesi
 * Hedef:   P95 < 500ms, P99 < 2s, 0 HTTP 5xx
 *
 * Çalıştırma:
 *   k6 run --env BASE_URL=http://localhost:5000 load-tests/k6-dashboard.js
 */

import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const dashboardDuration = new Trend('dashboard_duration', true);
const errorRate = new Rate('dashboard_errors');

export const options = {
  stages: [
    { duration: '10s', target: 50 },
    { duration: '1m',  target: 100 },   // peak: 100 concurrent admins
    { duration: '30s', target: 100 },   // sustain
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    dashboard_duration: ['p(95)<500', 'p(99)<2000'],
    dashboard_errors: ['rate<0.01'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

// Admin tokens — replace with real tokens from a setup script
const ADMIN_TOKENS = Array.from({ length: 100 }, (_, i) => `ADMIN_TOKEN_${i}`);

export default function () {
  const token = ADMIN_TOKENS[__VU % ADMIN_TOKENS.length];

  const params = {
    headers: { 'Authorization': `Bearer ${token}` },
    timeout: '10s',
  };

  group('Admin Dashboard Load', () => {
    // Dashboard özeti
    const dashRes = http.get(`${BASE_URL}/api/dashboard/admin`, params);
    dashboardDuration.add(dashRes.timings.duration);

    const dashOk = check(dashRes, {
      'dashboard 200': (r) => r.status === 200,
      'no 5xx': (r) => r.status < 500,
    });
    if (!dashOk) errorRate.add(1);

    sleep(0.1);

    // Bekleyen mazeret sayısı
    const excuseRes = http.get(`${BASE_URL}/api/excuses/summary`, params);
    check(excuseRes, {
      'excuse summary 200': (r) => r.status === 200,
    });

    sleep(0.1);

    // Aktif dönem
    const semRes = http.get(`${BASE_URL}/api/semesters/current`, params);
    check(semRes, {
      'current semester 200': (r) => r.status === 200,
    });
  });

  sleep(1 + Math.random()); // 1–2s think time between page loads
}
