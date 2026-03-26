import type { AttendanceStatusType } from '@/types/attendance.types';
import type { SelectOption } from '@/components/atoms/Select';

// ═══════════════════════════════════════════════════════════════════════════════
// ATTENDANCE MANAGEMENT LOCAL TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export interface PendingChange {
  recordId: number;
  studentName: string;
  originalStatus: string;
  newStatus: AttendanceStatusType;
}

export interface CourseInfo {
  courseId: number;
  courseName: string;
  courseCode: string;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN STATUS OPTIONS (3 Seçenek: Katıldı / Katılmadı / Mazeretli)
// ═══════════════════════════════════════════════════════════════════════════════

export const ATTENDANCE_STATUS_OPTIONS: {
  value: AttendanceStatusType;
  label: string;
  badgeVariant: 'success' | 'error' | 'info';
}[] = [
  { value: 'PresentOnTime', label: 'Katıldı', badgeVariant: 'success' },
  { value: 'Absent', label: 'Katılmadı', badgeVariant: 'error' },
  { value: 'Excused', label: 'Mazeretli', badgeVariant: 'info' },
];

/** Select component uyumlu seçenekler */
export const ATTENDANCE_SELECT_OPTIONS: SelectOption[] = [
  { value: 'PresentOnTime', label: 'Katıldı' },
  { value: 'Absent', label: 'Katılmadı' },
  { value: 'Excused', label: 'Mazeretli' },
];

// ═══════════════════════════════════════════════════════════════════════════════
// DISPLAY STATUS MAP — Report DTO string → görüntüleme konfigürasyonu
// ═══════════════════════════════════════════════════════════════════════════════

export interface DisplayStatusConfig {
  label: string;
  badgeVariant: 'success' | 'warning' | 'error' | 'info' | 'default';
  textClass: string;
  bgClass: string;
}

export const DISPLAY_STATUS_MAP: Record<string, DisplayStatusConfig> = {
  'Katıldı': {
    label: 'Katıldı',
    badgeVariant: 'success',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    bgClass: 'bg-emerald-50 dark:bg-emerald-500/10',
  },
  'Katılmadı': {
    label: 'Katılmadı',
    badgeVariant: 'error',
    textClass: 'text-red-600 dark:text-red-400',
    bgClass: 'bg-red-50 dark:bg-red-500/10',
  },
  'Sınıf Dışında': {
    label: 'Sınıf Dışı',
    badgeVariant: 'warning',
    textClass: 'text-mtu-orange-600 dark:text-mtu-orange-400',
    bgClass: 'bg-mtu-orange-50 dark:bg-mtu-orange-500/10',
  },
  'Mazeretli': {
    label: 'Mazeretli',
    badgeVariant: 'info',
    textClass: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    bgClass: 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10',
  },
};

/** Report DTO string → display config */
export function getDisplayStatus(backendStatus: string): DisplayStatusConfig {
  return DISPLAY_STATUS_MAP[backendStatus] ?? {
    label: backendStatus || 'Bilinmiyor',
    badgeVariant: 'default' as const,
    textClass: 'text-mtu-gray-600 dark:text-mtu-gray-400',
    bgClass: 'bg-mtu-gray-50 dark:bg-mtu-gray-500/10',
  };
}

/** Report DTO string → seçilebilir enum değeri (Sınıf Dışında → PresentOnTime) */
export function mapBackendStatusToEditableType(backendStatus: string): AttendanceStatusType {
  const normalized = backendStatus.toLowerCase().trim();

  if (normalized.includes('mazeretli'))
    return 'Excused';
  if (normalized.includes('katılmadı') || normalized.includes('devamsız'))
    return 'Absent';
  // "Katıldı" ve "Sınıf Dışında" ikisi de admin açısından "Katıldı"
  return 'PresentOnTime';
}

export function getStatusLabel(statusType: AttendanceStatusType): string {
  return ATTENDANCE_STATUS_OPTIONS.find(o => o.value === statusType)?.label ?? 'Bilinmiyor';
}

// ═══════════════════════════════════════════════════════════════════════════════
// ATTENDANCE COLOR HELPER
// ═══════════════════════════════════════════════════════════════════════════════

export function getAttendanceColor(rate: number): string {
  if (rate >= 80) return '#10b981';
  if (rate >= 60) return '#f59e0b';
  return '#ef4444';
}

// ═══════════════════════════════════════════════════════════════════════════════
// COURSE TYPE CONFIG
// ═══════════════════════════════════════════════════════════════════════════════

export function getCourseTypeConfig(courseType: string): { label: string; badgeVariant: 'info' | 'warning' | 'error' | 'secondary'; className?: string } {
  if (courseType === 'Theoretical') return { label: 'Teorik', badgeVariant: 'info' };
  if (courseType === 'Practical') return { label: 'Uygulama', badgeVariant: 'warning' };
  if (courseType === 'Midterm') return { label: 'Vize Sınavı', badgeVariant: 'error', className: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30' };
  if (courseType === 'Final') return { label: 'Final Sınavı', badgeVariant: 'warning', className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30' };
  if (courseType === 'Makeup') return { label: 'Bütünleme Sınavı', badgeVariant: 'info', className: 'bg-mtu-turquoise-50 text-mtu-turquoise-700 border-mtu-turquoise-200 dark:bg-mtu-turquoise-500/10 dark:text-mtu-turquoise-400 dark:border-mtu-turquoise-500/30' };
  return { label: 'Karma', badgeVariant: 'secondary' };
}
