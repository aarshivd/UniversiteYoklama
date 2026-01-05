import { ROLE_METADATA, type UserRole } from './constants';

// ============================================================================
// ROLE FORMATTERS
// ============================================================================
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

// ============================================================================
// DATE FORMATTERS
// ============================================================================
export function formatDate(date: Date | string, options?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...options,
  });
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTimeSpan(timeSpan: string): string {
  // "08:30:00" -> "08:30"
  const parts = timeSpan.split(':');
  return `${parts[0]}:${parts[1]}`;
}

export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'Az önce';
  if (diffMin < 60) return `${diffMin} dakika önce`;
  if (diffHour < 24) return `${diffHour} saat önce`;
  if (diffDay < 7) return `${diffDay} gün önce`;
  return formatDate(d);
}

// ============================================================================
// NUMBER FORMATTERS
// ============================================================================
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

// ============================================================================
// STRING FORMATTERS
// ============================================================================
export function formatStudentNumber(studentNumber: string): string {
  // "2021123456" -> "2021-123-456"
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
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return `${str.slice(0, length)}...`;
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

// ============================================================================
// FILE FORMATTERS
// ============================================================================
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

// ============================================================================
// COURSE FORMATTERS
// ============================================================================
export function formatCourseCode(code: string): string {
  // "BLM101" -> "BLM 101"
  return code.replace(/([A-Za-z]+)(\d+)/, '$1 $2');
}

export function formatSessionType(type: string): string {
  const types: Record<string, string> = {
    Theoretical: 'Teorik',
    Practical: 'Uygulama',
  };
  return types[type] || type;
}
