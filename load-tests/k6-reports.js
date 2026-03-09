/**
 * k6 Load Test — Reports Endpoints
 *
 * Senaryo: 500 eş zamanlı rapor isteği (öğrenci + öğretmen + admin mix)
 * Hedef:   P95 < 500ms, P99 < 2s, 0 HTTP 5xx
 *
 * Çalıştırma:
 *   k6 run --env BASE_URL=http://localhost:5000 load-tests/k6-reports.js
 */

import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const reportDuration = new Trend('report_duration', true);
const errorRate = new Rate('report_errors');

export const options = {
  stages: [
    { duration: '20s', target: 100 },
    { duration: '1m',  target: 500 },   // peak: 500 concurrent report requests
    { duration: '30s', target: 500 },   // sustain
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    report_duration: ['p(95)<500', 'p(99)<2000'],
    report_errors: ['rate<0.01'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

// Mix of user tokens — 60% student, 30% teacher, 10% admin
const STUDENT_TOKENS = Array.from({ length: 300 }, (_, i) => ({ type: 'student', token: `STUDENT_TOKEN_${i}` }));
const TEACHER_TOKENS = Array.from({ length: 150 }, (_, i) => ({ type: 'teacher', token: `TEACHER_TOKEN_${i}` }));
const ADMIN_TOKENS   = Array.from({ length: 50  }, (_, i) => ({ type: 'admin',   token: `ADMIN_TOKEN_${i}` }));
const ALL_USERS = [...STUDENT_TOKENS, ...TEACHER_TOKENS, ...ADMIN_TOKENS];

const REPORT_ENDPOINTS = {
  student: [
    '/api/reports/student/all-courses',
    '/api/reports/student/detailed',
  ],
  teacher: [
    '/api/reports/teacher/courses',
    '/api/reports/teacher/detailed',
    '/api/reports/teacher/risk-summary',
  ],
  admin: [
    '/api/reports/admin',
    '/api/reports/admin/dashboard',
    '/api/reports/admin/risk-summary',
  ],
};

const DATE_PARAMS = '?startDate=2026-02-01&endDate=2026-05-31';

export default function () {
  const user = ALL_USERS[__VU % ALL_USERS.length];

  const params = {
    headers: { 'Authorization': `Bearer ${user.token}` },
    timeout: '15s',
  };

  const endpoints = REPORT_ENDPOINTS[user.type];
  const endpoint = endpoints[Math.floor(Math.random() * endpoints.length)];

  group(`Report: ${user.type}`, () => {
    const res = http.get(`${BASE_URL}${endpoint}${DATE_PARAMS}`, params);
    reportDuration.add(res.timings.duration);

    const ok = check(res, {
      'report 200': (r) => r.status === 200,
      'no 5xx': (r) => r.status < 500,
      'response time < 2s': (r) => r.timings.duration < 2000,
    });

    if (!ok) errorRate.add(1);
  });

  sleep(0.5 + Math.random());
}
