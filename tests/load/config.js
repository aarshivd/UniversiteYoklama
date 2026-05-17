export const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';
export const TEACHER_EMAIL = __ENV.TEACHER_EMAIL || 'ogretmen@ozal.edu.tr';
export const TEACHER_PASSWORD = __ENV.TEACHER_PASSWORD || 'Ogretmen123';
export const STUDENT_EMAIL_PREFIX = __ENV.STUDENT_EMAIL_PREFIX || 'ogrenci';
export const STUDENT_PASSWORD = __ENV.STUDENT_PASSWORD || 'Ogrenci123';
export const STUDENT_COUNT = parseInt(__ENV.STUDENT_COUNT || '50');

export const THRESHOLDS = {
  http_req_duration: ['p(95)<1000', 'p(99)<2000'],
  http_req_failed: ['rate<0.01'],
};
