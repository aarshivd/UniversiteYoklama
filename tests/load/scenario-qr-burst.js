import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';
import { BASE_URL, TEACHER_EMAIL, TEACHER_PASSWORD, STUDENT_EMAIL_PREFIX, STUDENT_PASSWORD, STUDENT_COUNT, THRESHOLDS } from './config.js';
import { loginAs, authHeaders, randomStudentEmail } from './helpers.js';

const submitErrors = new Counter('qr_submit_errors');
const submitDuration = new Trend('qr_submit_duration', true);

export const options = {
  scenarios: {
    qr_burst: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 200 },
        { duration: '20s', target: 1000 },
        { duration: '30s', target: 1000 },
        { duration: '10s', target: 0 },
      ],
    },
  },
  thresholds: {
    ...THRESHOLDS,
    'qr_submit_duration': ['p(95)<800', 'p(99)<1500'],
  },
};

let teacherToken;
let activeSessionId;
let qrCodeData;

export function setup() {
  teacherToken = loginAs(TEACHER_EMAIL, TEACHER_PASSWORD);

  const sessionsRes = http.get(
    `${BASE_URL}/api/attendance/teacher/active-sessions`,
    { headers: authHeaders(teacherToken) },
  );
  check(sessionsRes, { 'active sessions 200': (r) => r.status === 200 });

  const sessions = JSON.parse(sessionsRes.body)?.data ?? [];
  if (sessions.length === 0) {
    console.warn('No active session found. Start a session before running this test.');
    return null;
  }

  const session = sessions[0];
  activeSessionId = session.id;
  qrCodeData = session.qrCodeData;

  return { sessionId: activeSessionId, qrCodeData, teacherToken };
}

export default function (data) {
  if (!data?.sessionId) {
    sleep(1);
    return;
  }

  const vuIndex = __VU % STUDENT_COUNT;
  const studentEmail = randomStudentEmail(STUDENT_EMAIL_PREFIX, vuIndex);
  const studentToken = loginAs(studentEmail, STUDENT_PASSWORD);

  const payload = JSON.stringify({
    qrCodeData: data.qrCodeData,
    sessionId: data.sessionId,
    latitude: 38.3552 + (Math.random() - 0.5) * 0.001,
    longitude: 38.3189 + (Math.random() - 0.5) * 0.001,
  });

  const start = Date.now();
  const res = http.post(
    `${BASE_URL}/api/attendance/submit`,
    payload,
    { headers: authHeaders(studentToken) },
  );
  submitDuration.add(Date.now() - start);

  const ok = check(res, {
    'submit 200 or 409': (r) => r.status === 200 || r.status === 409,
  });
  if (!ok) submitErrors.add(1);

  sleep(0.5);
}

export function teardown(data) {
  if (data?.teacherToken && data?.sessionId) {
    http.post(
      `${BASE_URL}/api/attendance/sessions/${data.sessionId}/end`,
      null,
      { headers: authHeaders(data.teacherToken) },
    );
  }
}
