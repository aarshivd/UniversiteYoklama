import { getNow } from '@/utils/timeUtils';

import {
  ROLE_METADATA,
  ATTENDANCE_STATUS_CONFIG,
  EXCUSE_STATUS_CONFIG,
  SESSION_TYPES,
  COURSE_TYPES,
  DAYS_OF_WEEK,
  type UserRole,
  type AttendanceStatus,
  type ExcuseStatus,
} from './constants';



export function getRoleLabel(role: string): string {
  return ROLE_METADATA[role as UserRole]?.label || role;
}


export function getRoleColor(role: string): string {
  return ROLE_METADATA[role as UserRole]?.color || 'text-gray-600';
}


export function getRoleBgColor(role: string): string {
  return ROLE_METADATA[role as UserRole]?.bgColor || 'bg-gray-100';
}


export function getDashboardPath(role: string): string {
  return ROLE_METADATA[role as UserRole]?.dashboardPath || '/';
}



export function getAttendanceStatusLabel(status: string): string {
  return ATTENDANCE_STATUS_CONFIG[status as AttendanceStatus]?.label || status;
}


export function getAttendanceStatusColor(status: string): string {
  return ATTENDANCE_STATUS_CONFIG[status as AttendanceStatus]?.color || 'text-gray-600';
}


export function getAttendanceStatusBgColor(status: string): string {
  return ATTENDANCE_STATUS_CONFIG[status as AttendanceStatus]?.bgColor || 'bg-gray-100';
}


export function getAttendanceStatusIcon(status: string): string {
  return ATTENDANCE_STATUS_CONFIG[status as AttendanceStatus]?.icon || 'Circle';
}



export function getExcuseStatusLabel(status: string): string {
  return EXCUSE_STATUS_CONFIG[status as ExcuseStatus]?.label || status;
}


export function getExcuseStatusColor(status: string): string {
  return EXCUSE_STATUS_CONFIG[status as ExcuseStatus]?.color || 'text-gray-600';
}


export function getExcuseStatusBgColor(status: string): string {
  return EXCUSE_STATUS_CONFIG[status as ExcuseStatus]?.bgColor || 'bg-gray-100';
}


export function getExcuseStatusIcon(status: string): string {
  return EXCUSE_STATUS_CONFIG[status as ExcuseStatus]?.icon || 'Circle';
}


const SESSION_TYPE_LABELS: Record<string, string> = {
  [SESSION_TYPES.THEORETICAL]: 'Teorik',
  [SESSION_TYPES.PRACTICAL]: 'Uygulama',
};

const COURSE_TYPE_LABELS: Record<string, string> = {
  [COURSE_TYPES.THEORETICAL]: 'Teorik',
  [COURSE_TYPES.PRACTICAL]: 'Uygulama',
  [COURSE_TYPES.BOTH]: 'Teorik + Uygulama',
};


export function formatSessionType(type: string): string {
  return SESSION_TYPE_LABELS[type] || type;
}


export function getSessionTypeLabel(type: string): string {
  return formatSessionType(type);
}


export function getCourseTypeLabel(type: string): string {
  return COURSE_TYPE_LABELS[type] || type;
}



export function getDayLabel(dayNumber: number): string {
  const day = DAYS_OF_WEEK.find((d) => d.value === dayNumber);
  return day?.label || '';
}


export function getDayShortLabel(dayNumber: number): string {
  const day = DAYS_OF_WEEK.find((d) => d.value === dayNumber);
  return day?.short || '';
}



function parseAsUtc(input: string): Date {
  if (!input) return new Date(NaN);
  if (/Z$|[+-]\d{2}:?\d{2}$/.test(input)) return new Date(input);
  return new Date(input + 'Z');
}


export function formatDate(
  date: Date | string,
  options?: Intl.DateTimeFormatOptions,
  timeZone?: string
): string {
  const d = typeof date === 'string' ? parseAsUtc(date) : date;
  if (isNaN(d.getTime())) return '';

  return d.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(timeZone ? { timeZone } : {}),
    ...options,
  });
}


export function formatDateTime(date: Date | string, timeZone?: string): string {
  const d = typeof date === 'string' ? parseAsUtc(date) : date;
  if (isNaN(d.getTime())) return '';

  return d.toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...(timeZone ? { timeZone } : {}),
  });
}


export function formatTime(date: Date | string, timeZone?: string): string {
  const d = typeof date === 'string' ? parseAsUtc(date) : date;
  if (isNaN(d.getTime())) return '';

  return d.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    ...(timeZone ? { timeZone } : {}),
  });
}


export function formatTimeSpan(timeSpan: string): string {
  const parts = timeSpan.split(':');
  if (parts.length < 2) return timeSpan;
  return `${parts[0]}:${parts[1]}`;
}


export function formatRelativeTime(date: Date | string, timeZone?: string): string {
  const d = typeof date === 'string' ? parseAsUtc(date) : date;
  if (isNaN(d.getTime())) return '';

  const now = getNow();
  const diffMs = now.getTime() - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 0) return 'Şimdi';
  if (diffSec < 60) return 'Az önce';
  if (diffMin < 60) return `${diffMin} dakika önce`;
  if (diffHour < 24) return `${diffHour} saat önce`;
  if (diffDay < 7) return `${diffDay} gün önce`;
  return formatDate(d, undefined, timeZone);
}


export function formatDateLong(date: Date | string, timeZone?: string): string {
  const d = typeof date === 'string' ? parseAsUtc(date) : date;
  if (isNaN(d.getTime())) return '';

  return d.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(timeZone ? { timeZone } : {}),
  });
}


export function formatWeekday(date: Date | string, timeZone?: string): string {
  const d = typeof date === 'string' ? parseAsUtc(date) : date;
  if (isNaN(d.getTime())) return '';

  return d.toLocaleDateString('tr-TR', {
    weekday: 'long',
    ...(timeZone ? { timeZone } : {}),
  });
}



export function formatNumber(num: number): string {
  return new Intl.NumberFormat('tr-TR').format(num);
}


export function formatPercentage(value: number, decimals = 1): string {
  return `%${value.toFixed(decimals)}`;
}


export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  }).format(value);
}


export function formatDecimal(value: number, decimals = 2): string {
  return value.toFixed(decimals).replace('.', ',');
}



export function formatStudentNumber(studentNumber: string): string {
  if (studentNumber.length !== 10) return studentNumber;
  return `${studentNumber.slice(0, 4)}-${studentNumber.slice(4, 7)}-${studentNumber.slice(7)}`;
}


export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6, 8)} ${cleaned.slice(8)}`;
  }
  return phone;
}


export function getInitials(name: string): string {
  if (!name) return '';
  return name
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .join('')
    .toUpperCase()
    .slice(0, 2);
}



export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const size = sizes[i] || 'GB';
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${size}`;
}


export function getFileExtension(filename: string): string {
  const parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1]?.toLowerCase() || '' : '';
}



export function formatCourseCode(code: string): string {
  return code.replace(/([A-Za-z]+)(\d+)/, '$1 $2');
}


export function formatCredits(credits: number): string {
  return `${credits} Kredi`;
}


export function formatTimeRange(startTime: string, endTime: string): string {
  return `${formatTimeSpan(startTime)} - ${formatTimeSpan(endTime)}`;
}



export function downloadFile(content: string, fileName: string, mimeType: string): void {
  const needsBOM = mimeType.includes('csv');
  const BOM = '\uFEFF';
  const finalContent = needsBOM ? BOM + content : content;

  const blob = new Blob([finalContent], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

