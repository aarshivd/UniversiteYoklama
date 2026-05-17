import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';
import { BASE_URL, THRESHOLDS } from './config.js';
import { loginAs, authHeaders } from './helpers.js';

const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'admin@ozal.edu.tr';
const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || 'Admin123';

const dashboardDuration = new Trend('admin_dashboard_duration', true);
const reportsDuration = new Trend('admin_reports_duration', true);

export const options = {
  scenarios: {
    admin_browse: {
      executor: 'constant-vus',
      vus: 20,
      duration: '3m',
    },
  },
  thresholds: {
    ...THRESHOLDS,
    'admin_dashboard_duration': ['p(95)<500'],
    'admin_reports_duration': ['p(95)<2000'],
  },
};

export function setup() {
  return { token: loginAs(ADMIN_EMAIL, ADMIN_PASSWORD) };
}

export default function (data) {
  const headers = authHeaders(data.token);

  const actions = [
    () => {
      const start = Date.now();
      const r = http.get(`${BASE_URL}/api/dashboard/admin`, { headers });
      dashboardDuration.add(Date.now() - start);
      check(r, { 'dashboard 200': (res) => res.status === 200 });
    },
    () => {
      const start = Date.now();
      const r = http.get(`${BASE_URL}/api/courses?page=1&pageSize=20`, { headers });
      check(r, { 'courses 200': (res) => res.status === 200 });
    },
    () => {
      const start = Date.now();
      const r = http.get(`${BASE_URL}/api/reports/attendance?page=1&pageSize=50`, { headers });
      reportsDuration.add(Date.now() - start);
      check(r, { 'reports 200 or 204': (res) => res.status === 200 || res.status === 204 });
    },
    () => {
      const r = http.get(`${BASE_URL}/api/users?role=Student&page=1&pageSize=20`, { headers });
      check(r, { 'users 200': (res) => res.status === 200 });
    },
  ];

  const action = actions[Math.floor(Math.random() * actions.length)];
  action();

  sleep(Math.random() * 3 + 1);
}
