import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Counter } from 'k6/metrics';
import { BASE_URL, TEACHER_EMAIL, TEACHER_PASSWORD, THRESHOLDS } from './config.js';
import { loginAs, authHeaders } from './helpers.js';

const cacheHits = new Counter('output_cache_hits');
const pollDuration = new Trend('live_poll_duration', true);

export const options = {
  scenarios: {
    live_monitoring: {
      executor: 'constant-vus',
      vus: 100,
      duration: '2m',
    },
  },
  thresholds: {
    ...THRESHOLDS,
    'live_poll_duration': ['p(95)<200'],
  },
};

export function setup() {
  const token = loginAs(TEACHER_EMAIL, TEACHER_PASSWORD);
  const sessionsRes = http.get(
    `${BASE_URL}/api/attendance/teacher/active-sessions`,
    { headers: authHeaders(token) },
  );
  const sessions = JSON.parse(sessionsRes.body)?.data ?? [];
  return { sessionId: sessions[0]?.id ?? null, token };
}

export default function (data) {
  if (!data?.sessionId) {
    sleep(1);
    return;
  }

  const token = loginAs(TEACHER_EMAIL, TEACHER_PASSWORD);

  const start = Date.now();
  const res = http.get(
    `${BASE_URL}/api/attendance/sessions/${data.sessionId}/live`,
    { headers: authHeaders(token) },
  );
  pollDuration.add(Date.now() - start);

  check(res, { 'live 200': (r) => r.status === 200 });

  if (res.headers['X-Cache'] === 'HIT' || res.headers['x-output-cache'] === 'HIT') {
    cacheHits.add(1);
  }

  sleep(10);
}
