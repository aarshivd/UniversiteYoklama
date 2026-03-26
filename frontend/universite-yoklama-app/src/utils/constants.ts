// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// MTÜ Yoklama Sistemi - Merkezi Sabitler
// ═══════════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════════
// USER ROLES - 5 Kademeli Hiyerarşi
// ═══════════════════════════════════════════════════════════════════════════════

export const USER_ROLES = {
  STUDENT: 'Student',
  TEACHER: 'Teacher',
  ADMIN: 'Admin',
  SUPER_ADMIN: 'SuperAdmin',
  ALFA_ADMIN: 'AlfaAdmin',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

/** Hem yönetim hem öğretmen arayüzüne erişebilen roller */
export const DUAL_ROLES: UserRole[] = [USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN, USER_ROLES.ALFA_ADMIN];

export function isDualRole(role: string): boolean {
  return DUAL_ROLES.includes(role as UserRole);
}

/** Rol hiyerarşisi (yüksek index = yüksek yetki) */
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  [USER_ROLES.STUDENT]: 1,
  [USER_ROLES.TEACHER]: 2,
  [USER_ROLES.ADMIN]: 3,
  [USER_ROLES.SUPER_ADMIN]: 4,
  [USER_ROLES.ALFA_ADMIN]: 5,
};

// ═══════════════════════════════════════════════════════════════════════════════
// ROLE METADATA
// ═══════════════════════════════════════════════════════════════════════════════

export const ROLE_METADATA: Record<
  UserRole,
  {
    label: string;
    description: string;
    color: string;
    bgColor: string;
    dashboardPath: string;
  }
> = {
  [USER_ROLES.STUDENT]: {
    label: 'Öğrenci',
    description: 'Derslere katılım ve yoklama',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
    dashboardPath: '/student/dashboard',
  },
  [USER_ROLES.TEACHER]: {
    label: 'Öğretim Görevlisi',
    description: 'Ders ve yoklama yönetimi',
    color: 'text-blue-600',
    bgColor: 'bg-blue-100 dark:bg-blue-900/30',
    dashboardPath: '/teacher/dashboard',
  },
  [USER_ROLES.ADMIN]: {
    label: 'Bölüm Danışmanı',
    description: 'Bölüm yönetimi',
    color: 'text-purple-600',
    bgColor: 'bg-purple-100 dark:bg-purple-900/30',
    dashboardPath: '/admin/dashboard',
  },
  [USER_ROLES.SUPER_ADMIN]: {
    label: 'Dekan',
    description: 'Fakülte yönetimi',
    color: 'text-orange-600',
    bgColor: 'bg-orange-100 dark:bg-orange-900/30',
    dashboardPath: '/superadmin/dashboard',
  },
  [USER_ROLES.ALFA_ADMIN]: {
    label: 'Rektör',
    description: 'Sistem yönetimi',
    color: 'text-red-600',
    bgColor: 'bg-red-100 dark:bg-red-900/30',
    dashboardPath: '/alfaadmin/dashboard',
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// ATTENDANCE STATUS
// ═══════════════════════════════════════════════════════════════════════════════

export const ATTENDANCE_STATUS = {
  PRESENT: 'Present',
  ABSENT: 'Absent',
  LATE: 'Late',
  EXCUSED: 'Excused',
} as const;

export type AttendanceStatus =
  (typeof ATTENDANCE_STATUS)[keyof typeof ATTENDANCE_STATUS];

export const ATTENDANCE_STATUS_CONFIG: Record<
  AttendanceStatus,
  {
    label: string;
    color: string;
    bgColor: string;
    icon: string;
  }
> = {
  [ATTENDANCE_STATUS.PRESENT]: {
    label: 'Katıldı',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
    icon: 'CheckCircle',
  },
  [ATTENDANCE_STATUS.ABSENT]: {
    label: 'Katılmadı',
    color: 'text-red-600',
    bgColor: 'bg-red-100 dark:bg-red-900/30',
    icon: 'XCircle',
  },
  [ATTENDANCE_STATUS.LATE]: {
    label: 'Geç Kaldı',
    color: 'text-amber-600',
    bgColor: 'bg-amber-100 dark:bg-amber-900/30',
    icon: 'Clock',
  },
  [ATTENDANCE_STATUS.EXCUSED]: {
    label: 'Mazeretli',
    color: 'text-blue-600',
    bgColor: 'bg-blue-100 dark:bg-blue-900/30',
    icon: 'FileText',
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// SESSION TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export const SESSION_TYPES = {
  THEORETICAL: 'Theoretical',
  PRACTICAL: 'Practical',
} as const;

export type SessionType = (typeof SESSION_TYPES)[keyof typeof SESSION_TYPES];

// ═══════════════════════════════════════════════════════════════════════════════
// COURSE TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export const COURSE_TYPES = {
  THEORETICAL: 'Theoretical',
  PRACTICAL: 'Practical',
  BOTH: 'Both',
} as const;

export type CourseType = (typeof COURSE_TYPES)[keyof typeof COURSE_TYPES];

// ═══════════════════════════════════════════════════════════════════════════════
// EXCUSE STATUS
// ═══════════════════════════════════════════════════════════════════════════════

export const EXCUSE_STATUS = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
} as const;

export type ExcuseStatus = (typeof EXCUSE_STATUS)[keyof typeof EXCUSE_STATUS];

export const EXCUSE_STATUS_CONFIG: Record<
  ExcuseStatus,
  {
    label: string;
    color: string;
    bgColor: string;
    icon: string;
  }
> = {
  [EXCUSE_STATUS.PENDING]: {
    label: 'Beklemede',
    color: 'text-amber-600',
    bgColor: 'bg-amber-100 dark:bg-amber-900/30',
    icon: 'Clock',
  },
  [EXCUSE_STATUS.APPROVED]: {
    label: 'Onaylandı',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
    icon: 'CheckCircle',
  },
  [EXCUSE_STATUS.REJECTED]: {
    label: 'Reddedildi',
    color: 'text-red-600',
    bgColor: 'bg-red-100 dark:bg-red-900/30',
    icon: 'XCircle',
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// DEVICE ERROR CODES
// ═══════════════════════════════════════════════════════════════════════════════

export const DEVICE_ERROR_CODES = {
  DEVICE_REQUIRED: 'DEVICE_REQUIRED',
  DEVICE_MISMATCH: 'DEVICE_MISMATCH',
  NO_ACTIVE_DEVICE: 'NO_ACTIVE_DEVICE',
  TOKEN_REVOKED: 'TOKEN_REVOKED',
  TOKEN_VERSION_MISMATCH: 'TOKEN_VERSION_MISMATCH',
  PENDING_REQUEST_EXISTS: 'PENDING_REQUEST_EXISTS',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  UNAUTHORIZED: 'UNAUTHORIZED',
} as const;

export type DeviceErrorCode =
  (typeof DEVICE_ERROR_CODES)[keyof typeof DEVICE_ERROR_CODES];

// ═══════════════════════════════════════════════════════════════════════════════
// DEVICE CHANGE REQUEST STATUS
// ═══════════════════════════════════════════════════════════════════════════════

export const DEVICE_CHANGE_REQUEST_STATUS = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
} as const;

export type DeviceChangeRequestStatus =
  (typeof DEVICE_CHANGE_REQUEST_STATUS)[keyof typeof DEVICE_CHANGE_REQUEST_STATUS];

export const DEVICE_CHANGE_REQUEST_STATUS_CONFIG: Record<
  DeviceChangeRequestStatus,
  {
    label: string;
    color: string;
    bgColor: string;
    icon: string;
  }
> = {
  [DEVICE_CHANGE_REQUEST_STATUS.PENDING]: {
    label: 'Beklemede',
    color: 'text-amber-600',
    bgColor: 'bg-amber-100 dark:bg-amber-900/30',
    icon: 'Clock',
  },
  [DEVICE_CHANGE_REQUEST_STATUS.APPROVED]: {
    label: 'Onaylandı',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
    icon: 'CheckCircle',
  },
  [DEVICE_CHANGE_REQUEST_STATUS.REJECTED]: {
    label: 'Reddedildi',
    color: 'text-red-600',
    bgColor: 'bg-red-100 dark:bg-red-900/30',
    icon: 'XCircle',
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// HTTP STATUS CODES
// ═══════════════════════════════════════════════════════════════════════════════

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// VALIDATION RULES
// ═══════════════════════════════════════════════════════════════════════════════

export const VALIDATION_RULES = {
  // Öğrenci numarası
  STUDENT_NUMBER_LENGTH: 10,
  STUDENT_NUMBER_PATTERN: /^\d{10}$/,

  // Telefon numarası
  PHONE_NUMBER_DIGITS: 10,
  PHONE_NUMBER_PATTERN: /^\d{10}$/,

  // E-posta
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  UNIVERSITY_EMAIL_DOMAIN: '@ozal.edu.tr',

  // Şifre
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_MAX_LENGTH: 128,

  // Genel
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 100,
  DESCRIPTION_MAX_LENGTH: 500,
  REASON_MAX_LENGTH: 1000,
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// DAYS OF WEEK (Turkish)
// ═══════════════════════════════════════════════════════════════════════════════

export const DAYS_OF_WEEK = [
  { value: 0, label: 'Pazar', short: 'Paz' },
  { value: 1, label: 'Pazartesi', short: 'Pzt' },
  { value: 2, label: 'Salı', short: 'Sal' },
  { value: 3, label: 'Çarşamba', short: 'Çar' },
  { value: 4, label: 'Perşembe', short: 'Per' },
  { value: 5, label: 'Cuma', short: 'Cum' },
  { value: 6, label: 'Cumartesi', short: 'Cmt' },
] as const;

// ═══════════════════════════════════════════════════════════════════════════════
// API ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════

export const API_ENDPOINTS = {
  // Auth
  AUTH: {
    LOGIN: '/api/auth/login',
    REGISTER: '/api/auth/register',
    LOGOUT: '/api/auth/logout',
    REFRESH: '/api/auth/refresh',
    VERIFY_EMAIL: '/api/auth/verify-email',
    FORGOT_PASSWORD: '/api/auth/forgot-password',
    RESET_PASSWORD: '/api/auth/reset-password',
    ME: '/api/auth/me',
  },
  // Dashboard
  DASHBOARD: {
    STUDENT: '/api/dashboard/student',
    TEACHER: '/api/dashboard/teacher',
    ADMIN: '/api/dashboard/admin',
    SUPER_ADMIN: '/api/dashboard/superadmin',
    ALFA_ADMIN: '/api/dashboard/alfaadmin',
  },
  // Attendance
  ATTENDANCE: {
    START_SESSION: '/api/attendance/start-session',
    END_SESSION: '/api/attendance/end-session',
    SUBMIT: '/api/attendance/submit',
    QR_CODE: '/api/attendance/qr-code',
    RECORDS: '/api/attendance/records',
  },
  // Courses
  COURSES: {
    BASE: '/api/courses',
    MY_COURSES: '/api/courses/my-courses',
    STUDENTS: (id: number) => `/api/courses/${id}/students`,
  },
  // Users
  USERS: {
    BASE: '/api/users',
    PROFILE: '/api/users/profile',
    CHANGE_PASSWORD: '/api/users/change-password',
    UPDATE_LANGUAGE: '/api/users/language',
  },
  // Excuses
  EXCUSES: {
    BASE: '/api/excuses',
    PENDING: '/api/excuses/pending',
    REVIEW: (id: number) => `/api/excuses/${id}/review`,
  },
  // Schedule
  SCHEDULE: {
    TEMPLATES: '/api/schedule/templates',
    SINGLE_SESSIONS: '/api/schedule/single-sessions',
    TODAY: '/api/schedule/today',
  },
  // Reports
  REPORTS: {
    STUDENT: '/api/reports/student',
    TEACHER: '/api/reports/teacher',
    ADMIN: '/api/reports/admin',
    EXPORT: '/api/reports/export',
  },
  // Device
  DEVICE: {
    REGISTER: '/api/device/register',
    CHANGE_REQUEST: '/api/device/change-request',
    PENDING_REQUESTS: '/api/device/pending-requests',
  },
  // Faculties & Departments
  FACULTIES: '/api/faculties',
  DEPARTMENTS: '/api/departments',
  CLASSROOMS: '/api/classrooms',
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// API CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

export const API_CONFIG = {
  // Timeout
  DEFAULT_TIMEOUT: 30000, // 30 saniye
  UPLOAD_TIMEOUT: 120000, // 2 dakika

  // Retry
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // 1 saniye
  RETRY_MULTIPLIER: 2,

  // Cache
  CACHE_TIME: 300000, // 5 dakika
  STALE_TIME: 60000, // 1 dakika
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// LOCAL STORAGE KEYS
// ═══════════════════════════════════════════════════════════════════════════════

export const STORAGE_KEYS = {
  // Auth
  ACCESS_TOKEN: 'mtu_access_token',
  TOKEN_EXPIRES_AT: 'mtu_token_expires_at',  // Token sona erme timestamp'i
  USER: 'mtu_user',
  DEVICE_ID: 'mtu_device_id',
  AUTH_EVENT: 'mtu_auth_event',  // Cross-tab auth sync için

  // UI Preferences
  THEME: 'mtu_theme',
  SIDEBAR_COLLAPSED: 'mtu_sidebar_collapsed',
  LANGUAGE: 'mtu_language',

  // App State
  NOTIFICATIONS: 'mtu_notifications',
  DRAFT_PREFIX: 'mtu_draft_',
  LAST_ROUTE: 'mtu_last_route',

  // Debug
  DEBUG_LOGS: 'mtu_debug_logs',
  DEBUG_CONFIG: 'mtu_debug_config',
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// TOKEN CONFIGURATION (Backend ile eşleşir)
// ═══════════════════════════════════════════════════════════════════════════════

export const TOKEN_CONFIG = {
  EXPIRY_MINUTES: 480,                        // Backend JWT expiry (8 saat)
  EXPIRY_SECONDS: 480 * 60,                   // 28800 saniye
  INACTIVITY_TIMEOUT_MINUTES: 15,             // 15 dakika inaktivitede uyar
  INACTIVITY_TIMEOUT_MS: 15 * 60 * 1000,     // 900000 ms
  WARNING_BEFORE_EXPIRY_MS: 2 * 60 * 1000,   // 2 dakika önce uyar
  CHECK_INTERVAL_MS: 30 * 1000,              // 30 saniyede bir kontrol
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// SESSION CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

export const SESSION_CONFIG = {
  // QR Kod
  QR_VALIDITY_MIN_MINUTES: 5,
  QR_VALIDITY_MAX_MINUTES: 120,
  QR_VALIDITY_DEFAULT_MINUTES: 30,
  QR_REFRESH_INTERVAL: 30000, // 30 saniye

  // Yoklama penceresi
  ATTENDANCE_WINDOW_MINUTES: 15,
  LATE_THRESHOLD_MINUTES: 10,

  // Konum
  LOCATION_ACCURACY_THRESHOLD: 100, // metre
  DEFAULT_LOCATION_RADIUS: 50, // metre
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// APP CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

export const APP_CONFIG = {
  APP_NAME: 'MTÜ Yoklama',
  APP_DESCRIPTION: 'Malatya Turgut Özal Üniversitesi Yoklama Sistemi',
  UNIVERSITY_NAME: 'Malatya Turgut Özal Üniversitesi',
  COPYRIGHT_YEAR: new Date().getFullYear(),

  // Pagination
  DEFAULT_PAGE_SIZE: 10,
  PAGE_SIZE_OPTIONS: [10, 25, 50, 100],

  // Session (SESSION_CONFIG'e referans)
  QR_REFRESH_INTERVAL: SESSION_CONFIG.QR_REFRESH_INTERVAL,
  SESSION_CHECK_INTERVAL: 60000, // 1 dakika
  TOKEN_REFRESH_THRESHOLD: 300000, // 5 dakika öncesi

  // UI
  TOAST_DURATION: 5000,
  DEBOUNCE_DELAY: 300,
  ANIMATION_DURATION: 300,

  // Breakpoints (Tailwind ile uyumlu)
  BREAKPOINTS: {
    SM: 640,
    MD: 768,
    LG: 1024,
    XL: 1280,
    '2XL': 1536,
  },
} as const;

export const BREAKPOINTS = APP_CONFIG.BREAKPOINTS;

// ═══════════════════════════════════════════════════════════════════════════════
// MTÜ KURUMSAL RENKLER
// ═══════════════════════════════════════════════════════════════════════════════

export const MTU_COLORS = {
  NAVY: '#262F59',
  TURQUOISE: '#12A7CD',
  GOLD: '#B99C71',
  ORANGE: '#EF7F1A',
  GRAY: '#727271',
} as const;
