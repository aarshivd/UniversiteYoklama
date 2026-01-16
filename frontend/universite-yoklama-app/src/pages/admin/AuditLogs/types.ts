// ═══════════════════════════════════════════════════════════════════════════════
// AUDIT LOGS TYPES
// ═══════════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// LOCAL TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface AuditLog {
  id: number;
  timestamp: string;
  activity: string;
  activityType: ActivityType;
  entityName: string;
  entityId?: number;
  userId?: number;
  userName?: string;
  userRole?: string;
  ipAddress?: string;
  details?: string;
}

export type ActivityType =
  | 'Create'
  | 'Update'
  | 'Delete'
  | 'Login'
  | 'Logout'
  | 'Attendance'
  | 'Excuse'
  | 'DeviceChange'
  | 'RoleChange'
  | 'System';

export interface AuditLogFilters {
  search: string;
  activityType?: ActivityType;
  startDate?: string;
  endDate?: string;
  userId?: number;
}

export interface AuditLogSummary {
  totalLogs: number;
  todayLogs: number;
  createCount: number;
  updateCount: number;
  deleteCount: number;
  loginCount: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

export const ACTIVITY_TYPES: { value: ActivityType; label: string; color: string; icon: string }[] = [
  { value: 'Create', label: 'Oluşturma', color: '#22c55e', icon: 'Plus' },
  { value: 'Update', label: 'Güncelleme', color: '#3b82f6', icon: 'Edit' },
  { value: 'Delete', label: 'Silme', color: '#ef4444', icon: 'Trash2' },
  { value: 'Login', label: 'Giriş', color: '#8b5cf6', icon: 'LogIn' },
  { value: 'Logout', label: 'Çıkış', color: '#6b7280', icon: 'LogOut' },
  { value: 'Attendance', label: 'Yoklama', color: '#12A7CD', icon: 'UserCheck' },
  { value: 'Excuse', label: 'Mazeret', color: '#f59e0b', icon: 'FileText' },
  { value: 'DeviceChange', label: 'Cihaz Değişikliği', color: '#ec4899', icon: 'Smartphone' },
  { value: 'RoleChange', label: 'Rol Değişikliği', color: '#14b8a6', icon: 'Shield' },
  { value: 'System', label: 'Sistem', color: '#64748b', icon: 'Settings' },
];

export const ACTIVITY_TYPE_OPTIONS = [
  { value: '', label: 'Tüm İşlemler' },
  ...ACTIVITY_TYPES.map((t) => ({ value: t.value, label: t.label })),
];

export const getActivityTypeConfig = (type: ActivityType) => {
  return ACTIVITY_TYPES.find((t) => t.value === type) || ACTIVITY_TYPES[ACTIVITY_TYPES.length - 1];
};

export const ENTITY_ICONS: Record<string, string> = {
  User: 'User',
  Student: 'GraduationCap',
  Teacher: 'Users',
  Course: 'BookOpen',
  Session: 'Calendar',
  Classroom: 'MapPin',
  Attendance: 'CheckSquare',
  Excuse: 'FileText',
  Device: 'Smartphone',
  Schedule: 'Clock',
  System: 'Settings',
};
