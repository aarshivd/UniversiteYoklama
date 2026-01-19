// ═══════════════════════════════════════════════════════════════════════════════
// AUDIT LOGS TYPES
// ═══════════════════════════════════════════════════════════════════════════════

// Re-export from device.types.ts for convenience
export type { DeviceAuditLog, DeviceAuditLogFilter } from '@/types/device.types';

// ─────────────────────────────────────────────────────────────────────────────
// ACTION TYPES - Backend ile uyumlu
// ─────────────────────────────────────────────────────────────────────────────

export type DeviceAuditAction =
  | 'DEVICE_REGISTERED'
  | 'DEVICE_MISMATCH'
  | 'DEVICE_LOGIN_SUCCESS'
  | 'DEVICE_CHANGE_REQUESTED'
  | 'DEVICE_CHANGE_APPROVED'
  | 'DEVICE_CHANGE_REJECTED'
  | 'DEVICE_CHANGE_CANCELLED'
  | 'DEVICE_CHANGE_EXPIRED'
  | 'DEVICE_DEACTIVATED'
  | 'DEVICE_PURGED'
  | 'TOKEN_VERSION_INCREMENTED'
  | 'TOKEN_REVOKED'
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'MW_DEVICE_VALIDATION_FAILED'
  | 'MW_TOKEN_VERSION_MISMATCH'
  | 'QR_CODE_REFRESHED'
  | 'QR_CODE_EXPIRED';

// ─────────────────────────────────────────────────────────────────────────────
// FILTER INTERFACE (Component state için)
// ─────────────────────────────────────────────────────────────────────────────

export interface AuditLogFilters {
  searchTerm: string;
  action?: DeviceAuditAction;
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
// SUMMARY INTERFACE
// ─────────────────────────────────────────────────────────────────────────────

export interface AuditLogSummary {
  totalLogs: number;
  todayLogs: number;
  successCount: number;
  failureCount: number;
  deviceRegistrations: number;
  loginAttempts: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS - Backend action'ları ile uyumlu
// ─────────────────────────────────────────────────────────────────────────────

export interface ActionConfig {
  value: string;
  label: string;
  color: string;
  icon: string;
}

export const AUDIT_ACTIONS: ActionConfig[] = [
  { value: 'DEVICE_REGISTERED', label: 'Cihaz Kaydı', color: '#22c55e', icon: 'Smartphone' },
  { value: 'DEVICE_MISMATCH', label: 'Cihaz Uyumsuzluğu', color: '#ef4444', icon: 'AlertTriangle' },
  { value: 'DEVICE_LOGIN_SUCCESS', label: 'Cihaz Girişi', color: '#3b82f6', icon: 'LogIn' },
  { value: 'DEVICE_CHANGE_REQUESTED', label: 'Değişiklik Talebi', color: '#f59e0b', icon: 'RefreshCw' },
  { value: 'DEVICE_CHANGE_APPROVED', label: 'Talep Onaylandı', color: '#22c55e', icon: 'CheckCircle' },
  { value: 'DEVICE_CHANGE_REJECTED', label: 'Talep Reddedildi', color: '#ef4444', icon: 'XCircle' },
  { value: 'DEVICE_CHANGE_CANCELLED', label: 'Talep İptal', color: '#6b7280', icon: 'Ban' },
  { value: 'DEVICE_CHANGE_EXPIRED', label: 'Talep Süresi Doldu', color: '#6b7280', icon: 'Clock' },
  { value: 'DEVICE_DEACTIVATED', label: 'Cihaz Deaktif', color: '#dc2626', icon: 'SmartphoneOff' },
  { value: 'DEVICE_PURGED', label: 'Cihaz Temizlendi', color: '#dc2626', icon: 'Trash2' },
  { value: 'TOKEN_VERSION_INCREMENTED', label: 'Token Güncellendi', color: '#8b5cf6', icon: 'Key' },
  { value: 'TOKEN_REVOKED', label: 'Token İptal', color: '#dc2626', icon: 'Ban' },
  { value: 'LOGIN_SUCCESS', label: 'Giriş Başarılı', color: '#22c55e', icon: 'LogIn' },
  { value: 'LOGIN_FAILED', label: 'Giriş Başarısız', color: '#ef4444', icon: 'LogOut' },
  { value: 'MW_DEVICE_VALIDATION_FAILED', label: 'Cihaz Doğrulama Hatası', color: '#ef4444', icon: 'ShieldAlert' },
  { value: 'MW_TOKEN_VERSION_MISMATCH', label: 'Token Uyumsuzluğu', color: '#f59e0b', icon: 'AlertTriangle' },
  { value: 'QR_CODE_REFRESHED', label: 'QR Yenilendi', color: '#12A7CD', icon: 'QrCode' },
  { value: 'QR_CODE_EXPIRED', label: 'QR Süresi Doldu', color: '#6b7280', icon: 'Clock' },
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
  };
};
