/**
 * k6 Load Test — QR Code Attendance Submission
 *
 * Senaryo: 1.000 öğrenci aynı oturum için eş zamanlı QR tarama
 * Hedef:   P95 < 500ms, P99 < 2s, 0 HTTP 5xx
 *
 * ÖN KOŞUL: Önce bir oturum başlatılmış ve SESSION_ID ile QR_DATA env'leri set edilmiş olmalı.
 *
 * Çalıştırma:
 *   k6 run \
 *     --env BASE_URL=http://localhost:5000 \
 *     --env SESSION_ID=42 \
 *     --env QR_DATA=<base64_qr_payload> \
 *     load-tests/k6-qr-scan.js
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';

const scanDuration = new Trend('qr_scan_duration', true);
const errorRate = new Rate('qr_scan_errors');
const attendanceCount = new Counter('attendance_submitted');

export const options = {
  stages: [
    { duration: '10s', target: 200 },   // ramp up
    { duration: '30s', target: 1000 },  // peak: 1k concurrent scanners
    { duration: '10s', target: 0 },     // ramp down
  ],
  thresholds: {
    qr_scan_duration: ['p(95)<500', 'p(99)<2000'],
    qr_scan_errors: ['rate<0.02'],       // < 2% (some duplicates expected)
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';
const SESSION_ID = __ENV.SESSION_ID || '1';
const QR_DATA = __ENV.QR_DATA || 'TEST_QR_DATA';

// Pre-generated student tokens (replace with real tokens from a setup script)
const STUDENT_TOKENS = Array.from({ length: 1000 }, (_, i) => `STUDENT_TOKEN_${i}`);

export function setup() {
  console.log(`QR Scan test: session=${SESSION_ID}, peak=1000 concurrent users`);
}

export default function () {
  const token = STUDENT_TOKENS[__VU % STUDENT_TOKENS.length];

  const payload = JSON.stringify({
    sessionId: parseInt(SESSION_ID),
    qrData: QR_DATA,
    latitude: 38.3552,
    longitude: 38.3095,
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    timeout: '10s',
  };

  const res = http.post(`${BASE_URL}/api/attendance/submit`, payload, params);

  scanDuration.add(res.timings.duration);

  const ok = check(res, {
    'accepted (200 or 409 duplicate)': (r) => r.status === 200 || r.status === 409,
    'no 5xx error': (r) => r.status < 500,
  });

  if (res.status === 200) {
    attendanceCount.add(1);
  }

  if (!ok) {
    errorRate.add(1);
  }

  sleep(Math.random() * 0.2);
}
