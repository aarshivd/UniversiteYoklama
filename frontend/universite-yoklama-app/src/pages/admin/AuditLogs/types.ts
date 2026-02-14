// ═══════════════════════════════════════════════════════════════════════════════
// AUDIT LOGS TYPES
// ═══════════════════════════════════════════════════════════════════════════════

// Re-export from device.types.ts for convenience
export type { DeviceAuditLog, DeviceAuditLogFilter } from '@/types/device.types';

// ─────────────────────────────────────────────────────────────────────────────
// ACTION CATEGORIES
// ─────────────────────────────────────────────────────────────────────────────

export type AuditActionCategory =
  | 'device'
  | 'auth'
  | 'course'
  | 'user'
  | 'attendance'
  | 'classroom'
  | 'semester'
  | 'excuse'
  | 'override'
  | 'faculty'
  | 'qr'
  | 'absence';

export const CATEGORY_OPTIONS = [
  { value: '', label: 'Tüm Kategoriler' },
  { value: 'device', label: 'Cihaz İşlemleri' },
  { value: 'auth', label: 'Kimlik Doğrulama' },
  { value: 'course', label: 'Ders İşlemleri' },
  { value: 'user', label: 'Kullanıcı İşlemleri' },
  { value: 'attendance', label: 'Yoklama İşlemleri' },
  { value: 'classroom', label: 'Derslik İşlemleri' },
  { value: 'semester', label: 'Dönem İşlemleri' },
  { value: 'excuse', label: 'Mazeret İşlemleri' },
  { value: 'override', label: 'Oturum Değişiklikleri' },
  { value: 'faculty', label: 'Fakülte/Bölüm İşlemleri' },
  { value: 'qr', label: 'QR Kod İşlemleri' },
  { value: 'absence', label: 'Devamsızlık Limiti' },
];

// ─────────────────────────────────────────────────────────────────────────────
// FILTER INTERFACE (Component state için)
// ─────────────────────────────────────────────────────────────────────────────

export interface AuditLogFilters {
  searchTerm: string;
  category?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
  userId?: number;
  departmentId?: number;
  facultyId?: number;
  isSuccess?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// PAGINATION STATE
// ─────────────────────────────────────────────────────────────────────────────

export interface PaginationState {
  page: number;
  pageSize: number;
  totalCount: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// SUMMARY INTERFACE (Backend AuditLogSummaryDto ile uyumlu)
// ─────────────────────────────────────────────────────────────────────────────

export interface AuditLogSummary {
  totalLogs: number;
  todayLogs: number;
  successCount: number;
  failureCount: number;
  deviceActions: number;
  courseActions: number;
  attendanceActions: number;
  userActions: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS - Backend action'ları ile uyumlu
// ─────────────────────────────────────────────────────────────────────────────

export interface ActionConfig {
  value: string;
  label: string;
  color: string;
  icon: string;
  category: AuditActionCategory;
}

export const AUDIT_ACTIONS: ActionConfig[] = [
  // ─── Device ───
  { value: 'DEVICE_REGISTERED', label: 'Cihaz Kaydı', color: '#22c55e', icon: 'Smartphone', category: 'device' },
  { value: 'DEVICE_MISMATCH', label: 'Cihaz Uyumsuzluğu', color: '#ef4444', icon: 'AlertTriangle', category: 'device' },
  { value: 'DEVICE_LOGIN_SUCCESS', label: 'Cihaz Girişi', color: '#3b82f6', icon: 'LogIn', category: 'device' },
  { value: 'DEVICE_CHANGE_REQUESTED', label: 'Değişiklik Talebi', color: '#f59e0b', icon: 'RefreshCw', category: 'device' },
  { value: 'DEVICE_CHANGE_APPROVED', label: 'Talep Onaylandı', color: '#22c55e', icon: 'CheckCircle', category: 'device' },
  { value: 'DEVICE_CHANGE_REJECTED', label: 'Talep Reddedildi', color: '#ef4444', icon: 'XCircle', category: 'device' },
  { value: 'DEVICE_CHANGE_CANCELLED', label: 'Talep İptal', color: '#6b7280', icon: 'Ban', category: 'device' },
  { value: 'DEVICE_CHANGE_EXPIRED', label: 'Talep Süresi Doldu', color: '#6b7280', icon: 'Clock', category: 'device' },
  { value: 'DEVICE_DEACTIVATED', label: 'Cihaz Deaktif', color: '#dc2626', icon: 'SmartphoneOff', category: 'device' },
  { value: 'DEVICE_PURGED', label: 'Cihaz Temizlendi', color: '#dc2626', icon: 'Trash2', category: 'device' },

  // ─── Auth ───
  { value: 'TOKEN_VERSION_INCREMENTED', label: 'Token Güncellendi', color: '#8b5cf6', icon: 'Key', category: 'auth' },
  { value: 'TOKEN_REVOKED', label: 'Token İptal', color: '#dc2626', icon: 'Ban', category: 'auth' },
  { value: 'LOGIN_SUCCESS', label: 'Giriş Başarılı', color: '#22c55e', icon: 'LogIn', category: 'auth' },
  { value: 'LOGIN_FAILED', label: 'Giriş Başarısız', color: '#ef4444', icon: 'LogOut', category: 'auth' },
  { value: 'MW_DEVICE_VALIDATION_FAILED', label: 'Cihaz Doğrulama Hatası', color: '#ef4444', icon: 'ShieldAlert', category: 'auth' },
  { value: 'MW_TOKEN_VERSION_MISMATCH', label: 'Token Uyumsuzluğu', color: '#f59e0b', icon: 'AlertTriangle', category: 'auth' },

  // ─── QR ───
  { value: 'QR_CODE_REFRESHED', label: 'QR Yenilendi', color: '#12A7CD', icon: 'QrCode', category: 'qr' },
  { value: 'QR_CODE_EXPIRED', label: 'QR Süresi Doldu', color: '#6b7280', icon: 'Clock', category: 'qr' },

  // ─── Course ───
  { value: 'COURSE_CREATED', label: 'Ders Oluşturuldu', color: '#8b5cf6', icon: 'BookOpen', category: 'course' },
  { value: 'COURSE_UPDATED', label: 'Ders Güncellendi', color: '#8b5cf6', icon: 'BookOpen', category: 'course' },
  { value: 'COURSE_DELETED', label: 'Ders Silindi', color: '#dc2626', icon: 'BookOpen', category: 'course' },
  { value: 'COURSE_STUDENT_ASSIGNED', label: 'Öğrenci Atandı', color: '#8b5cf6', icon: 'UserPlus', category: 'course' },
  { value: 'COURSE_STUDENTS_BULK_ASSIGNED', label: 'Toplu Öğrenci Atandı', color: '#8b5cf6', icon: 'Users', category: 'course' },
  { value: 'COURSE_STUDENTS_EXCEL_IMPORTED', label: 'Excel İmport', color: '#8b5cf6', icon: 'FileSpreadsheet', category: 'course' },

  // ─── User ───
  { value: 'USER_CREATED', label: 'Kullanıcı Oluşturuldu', color: '#3b82f6', icon: 'UserPlus', category: 'user' },
  { value: 'USER_UPDATED', label: 'Kullanıcı Güncellendi', color: '#3b82f6', icon: 'UserCog', category: 'user' },
  { value: 'USER_DELETED', label: 'Kullanıcı Silindi', color: '#dc2626', icon: 'UserMinus', category: 'user' },

  // ─── Attendance ───
  { value: 'SESSION_STARTED', label: 'Oturum Başlatıldı', color: '#06b6d4', icon: 'PlayCircle', category: 'attendance' },
  { value: 'SESSION_ENDED', label: 'Oturum Sonlandırıldı', color: '#06b6d4', icon: 'StopCircle', category: 'attendance' },
  { value: 'SESSION_FINALIZED', label: 'Oturum Kesinleştirildi', color: '#06b6d4', icon: 'CheckCircle2', category: 'attendance' },
  { value: 'ATTENDANCE_SUBMITTED', label: 'Yoklama Verildi', color: '#06b6d4', icon: 'ClipboardCheck', category: 'attendance' },

  // ─── Classroom ───
  { value: 'CLASSROOM_CREATED', label: 'Derslik Oluşturuldu', color: '#f59e0b', icon: 'Building', category: 'classroom' },
  { value: 'CLASSROOM_UPDATED', label: 'Derslik Güncellendi', color: '#f59e0b', icon: 'Building', category: 'classroom' },
  { value: 'CLASSROOM_DELETED', label: 'Derslik Silindi', color: '#dc2626', icon: 'Building', category: 'classroom' },

  // ─── Semester ───
  { value: 'SEMESTER_CREATED', label: 'Dönem Oluşturuldu', color: '#6366f1', icon: 'Calendar', category: 'semester' },
  { value: 'SEMESTER_UPDATED', label: 'Dönem Güncellendi', color: '#6366f1', icon: 'Calendar', category: 'semester' },
  { value: 'SEMESTER_DELETED', label: 'Dönem Silindi', color: '#dc2626', icon: 'Calendar', category: 'semester' },
  { value: 'SEMESTER_SET_CURRENT', label: 'Aktif Dönem Değiştirildi', color: '#6366f1', icon: 'CalendarCheck', category: 'semester' },

  // ─── Excuse ───
  { value: 'EXCUSE_SUBMITTED', label: 'Mazeret Gönderildi', color: '#ec4899', icon: 'FileText', category: 'excuse' },
  { value: 'EXCUSE_APPROVED', label: 'Mazeret Onaylandı', color: '#22c55e', icon: 'FileCheck', category: 'excuse' },
  { value: 'EXCUSE_REJECTED', label: 'Mazeret Reddedildi', color: '#ef4444', icon: 'FileX', category: 'excuse' },

  // ─── Session Override ───
  { value: 'SESSION_OVERRIDE_CREATED', label: 'Oturum Override Oluşturuldu', color: '#64748b', icon: 'Settings', category: 'override' },
  { value: 'SESSION_OVERRIDE_UPDATED', label: 'Oturum Override Güncellendi', color: '#64748b', icon: 'Settings', category: 'override' },
  { value: 'SESSION_OVERRIDE_DELETED', label: 'Oturum Override Silindi', color: '#dc2626', icon: 'Settings', category: 'override' },

  // ─── Single Session ───
  { value: 'SINGLE_SESSION_CREATED', label: 'Tek Oturum Oluşturuldu', color: '#64748b', icon: 'CalendarPlus', category: 'override' },
  { value: 'SINGLE_SESSION_UPDATED', label: 'Tek Oturum Güncellendi', color: '#64748b', icon: 'CalendarCog', category: 'override' },
  { value: 'SINGLE_SESSION_DELETED', label: 'Tek Oturum Silindi', color: '#dc2626', icon: 'CalendarX', category: 'override' },

  // ─── Session Template ───
  { value: 'SESSION_TEMPLATE_DELETED', label: 'Oturum Şablonu Silindi', color: '#dc2626', icon: 'Trash2', category: 'override' },

  // ─── Faculty / Department ───
  { value: 'FACULTY_CREATED', label: 'Fakülte Oluşturuldu', color: '#14b8a6', icon: 'GraduationCap', category: 'faculty' },
  { value: 'FACULTY_UPDATED', label: 'Fakülte Güncellendi', color: '#14b8a6', icon: 'GraduationCap', category: 'faculty' },
  { value: 'FACULTY_DELETED', label: 'Fakülte Silindi', color: '#dc2626', icon: 'GraduationCap', category: 'faculty' },
  { value: 'DEPARTMENT_CREATED', label: 'Bölüm Oluşturuldu', color: '#14b8a6', icon: 'Building2', category: 'faculty' },
  { value: 'DEPARTMENT_UPDATED', label: 'Bölüm Güncellendi', color: '#14b8a6', icon: 'Building2', category: 'faculty' },
  { value: 'DEPARTMENT_DELETED', label: 'Bölüm Silindi', color: '#dc2626', icon: 'Building2', category: 'faculty' },

  // ─── Absence Limit ───
  { value: 'ABSENCE_LIMIT_UPDATED', label: 'Devamsızlık Limiti Güncellendi', color: '#f97316', icon: 'AlertCircle', category: 'absence' },
];

export const AUDIT_ACTION_OPTIONS = [
  { value: '', label: 'Tüm İşlemler' },
  ...AUDIT_ACTIONS.map((a) => ({ value: a.value, label: a.label })),
];

export const SUCCESS_STATUS_OPTIONS = [
  { value: '', label: 'Tüm Durumlar' },
  { value: 'true', label: 'Başarılı' },
  { value: 'false', label: 'Başarısız' },
];

export const getActionConfig = (action: string): ActionConfig => {
  return AUDIT_ACTIONS.find((a) => a.value === action) || {
    value: action,
    label: action,
    color: '#64748b',
    icon: 'Activity',
    category: 'device' as AuditActionCategory,
  };
};

export const getActionsByCategory = (category: string): ActionConfig[] => {
  if (!category) return AUDIT_ACTIONS;
  return AUDIT_ACTIONS.filter((a) => a.category === category);
};
