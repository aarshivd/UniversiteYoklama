import http from 'k6/http';
import { check, fail } from 'k6';
import { BASE_URL } from './config.js';

export function loginAs(email, password) {
  const res = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email, password }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(res, { 'login 200': (r) => r.status === 200 });
  if (res.status !== 200) {
    fail(`Login failed for ${email}: ${res.status} — ${res.body}`);
  }
  const body = JSON.parse(res.body);
  return body.data?.accessToken ?? body.accessToken;
}

export function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export function randomStudentEmail(prefix, index) {
  return `${prefix}${String(index + 1).padStart(3, '0')}@ozal.edu.tr`;
}
