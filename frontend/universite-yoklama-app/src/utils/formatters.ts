// ═══════════════════════════════════════════════════════════════
// FORMATTERS
// MTÜ Yoklama Sistemi - Formatlama Fonksiyonları
// ═══════════════════════════════════════════════════════════════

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

// ═══════════════════════════════════════════════════════════════
// ROLE FORMATTERS
// ═══════════════════════════════════════════════════════════════

/** Rol etiketini döndürür */
export function getRoleLabel(role: string): string {
  return ROLE_METADATA[role as UserRole]?.label || role;
}

/** Rol rengini döndürür */
export function getRoleColor(role: string): string {
  return ROLE_METADATA[role as UserRole]?.color || 'text-gray-600';
}

/** Rol arka plan rengini döndürür */
export function getRoleBgColor(role: string): string {
  return ROLE_METADATA[role as UserRole]?.bgColor || 'bg-gray-100';
}

/** Role göre dashboard yolunu döndürür */
export function getDashboardPath(role: string): string {
  return ROLE_METADATA[role as UserRole]?.dashboardPath || '/';
}

// ═══════════════════════════════════════════════════════════════
// ATTENDANCE STATUS FORMATTERS
// ═══════════════════════════════════════════════════════════════

/** Yoklama durumu etiketini döndürür */
export function getAttendanceStatusLabel(status: string): string {
  return ATTENDANCE_STATUS_CONFIG[status as AttendanceStatus]?.label || status;
}

/** Yoklama durumu rengini döndürür */
export function getAttendanceStatusColor(status: string): string {
  return ATTENDANCE_STATUS_CONFIG[status as AttendanceStatus]?.color || 'text-gray-600';
}

/** Yoklama durumu arka plan rengini döndürür */
export function getAttendanceStatusBgColor(status: string): string {
  return ATTENDANCE_STATUS_CONFIG[status as AttendanceStatus]?.bgColor || 'bg-gray-100';
}

/** Yoklama durumu ikon adını döndürür */
export function getAttendanceStatusIcon(status: string): string {
  return ATTENDANCE_STATUS_CONFIG[status as AttendanceStatus]?.icon || 'Circle';
}

// ═══════════════════════════════════════════════════════════════
// EXCUSE STATUS FORMATTERS
// ═══════════════════════════════════════════════════════════════

/** Mazeret durumu etiketini döndürür */
export function getExcuseStatusLabel(status: string): string {
  return EXCUSE_STATUS_CONFIG[status as ExcuseStatus]?.label || status;
}

/** Mazeret durumu rengini döndürür */
export function getExcuseStatusColor(status: string): string {
  return EXCUSE_STATUS_CONFIG[status as ExcuseStatus]?.color || 'text-gray-600';
}

/** Mazeret durumu arka plan rengini döndürür */
export function getExcuseStatusBgColor(status: string): string {
  return EXCUSE_STATUS_CONFIG[status as ExcuseStatus]?.bgColor || 'bg-gray-100';
}

/** Mazeret durumu ikon adını döndürür */
export function getExcuseStatusIcon(status: string): string {
  return EXCUSE_STATUS_CONFIG[status as ExcuseStatus]?.icon || 'Circle';
}

// ═══════════════════════════════════════════════════════════════
// SESSION & COURSE TYPE FORMATTERS
// ═══════════════════════════════════════════════════════════════

const SESSION_TYPE_LABELS: Record<string, string> = {
  [SESSION_TYPES.THEORETICAL]: 'Teorik',
  [SESSION_TYPES.PRACTICAL]: 'Uygulama',
};

const COURSE_TYPE_LABELS: Record<string, string> = {
  [COURSE_TYPES.THEORETICAL]: 'Teorik',
  [COURSE_TYPES.PRACTICAL]: 'Uygulama',
  [COURSE_TYPES.BOTH]: 'Teorik + Uygulama',
};

/** Oturum tipini formatlar */
export function formatSessionType(type: string): string {
  return SESSION_TYPE_LABELS[type] || type;
}

/** Oturum tipi etiketini döndürür (alias) */
export function getSessionTypeLabel(type: string): string {
  return formatSessionType(type);
}

/** Ders tipi etiketini döndürür */
export function getCourseTypeLabel(type: string): string {
  return COURSE_TYPE_LABELS[type] || type;
}

// ═══════════════════════════════════════════════════════════════
// DAY FORMATTERS
// ═══════════════════════════════════════════════════════════════

/** Gün numarasından gün adını döndürür (0=Pazar) */
export function getDayLabel(dayNumber: number): string {
  const day = DAYS_OF_WEEK.find((d) => d.value === dayNumber);
  return day?.label || '';
}

/** Gün numarasından kısa gün adını döndürür */
export function getDayShortLabel(dayNumber: number): string {
  const day = DAYS_OF_WEEK.find((d) => d.value === dayNumber);
  return day?.short || '';
}

// ═══════════════════════════════════════════════════════════════
// DATE FORMATTERS
// ═══════════════════════════════════════════════════════════════

/** Tarihi formatlar (gün/ay/yıl) */
export function formatDate(
  date: Date | string,
  options?: Intl.DateTimeFormatOptions
): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';

  return d.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...options,
  });
}

/** Tarih ve saati formatlar */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';

  return d.toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Saati formatlar */
export function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';

  return d.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** TimeSpan'i formatlar ("08:30:00" -> "08:30") */
export function formatTimeSpan(timeSpan: string): string {
  const parts = timeSpan.split(':');
  if (parts.length < 2) return timeSpan;
  return `${parts[0]}:${parts[1]}`;
}

/** Göreli zamanı formatlar */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';

  const now = new Date();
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
  return formatDate(d);
}

/** Tarihi uzun formatta döndürür (5 Ocak 2024) */
export function formatDateLong(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';

  return d.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** Haftanın gününü döndürür */
export function formatWeekday(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';

  return d.toLocaleDateString('tr-TR', { weekday: 'long' });
}

// ═══════════════════════════════════════════════════════════════
// NUMBER FORMATTERS
// ═══════════════════════════════════════════════════════════════

/** Sayıyı Türkçe formatında döndürür */
export function formatNumber(num: number): string {
  return new Intl.NumberFormat('tr-TR').format(num);
}

/** Yüzdeyi formatlar */
export function formatPercentage(value: number, decimals = 1): string {
  return `%${value.toFixed(decimals)}`;
}

/** Para birimini formatlar */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  }).format(value);
}

/** Ondalık sayıyı formatlar */
export function formatDecimal(value: number, decimals = 2): string {
  return value.toFixed(decimals).replace('.', ',');
}

// ═══════════════════════════════════════════════════════════════
// STRING FORMATTERS
// ═══════════════════════════════════════════════════════════════

/** Öğrenci numarasını formatlar ("2021123456" -> "2021-123-456") */
export function formatStudentNumber(studentNumber: string): string {
  if (studentNumber.length !== 10) return studentNumber;
  return `${studentNumber.slice(0, 4)}-${studentNumber.slice(4, 7)}-${studentNumber.slice(7)}`;
}

/** Telefon numarasını formatlar */
export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6, 8)} ${cleaned.slice(8)}`;
  }
  return phone;
}

/** İsimden baş harfleri alır */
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

// ═══════════════════════════════════════════════════════════════
// FILE FORMATTERS
// ═══════════════════════════════════════════════════════════════

/** Dosya boyutunu formatlar */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const size = sizes[i] || 'GB';
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${size}`;
}

/** Dosya uzantısını döndürür */
export function getFileExtension(filename: string): string {
  const parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1]?.toLowerCase() || '' : '';
}

// ═══════════════════════════════════════════════════════════════
// COURSE FORMATTERS
// ═══════════════════════════════════════════════════════════════

/** Ders kodunu formatlar ("BLM101" -> "BLM 101") */
export function formatCourseCode(code: string): string {
  return code.replace(/([A-Za-z]+)(\d+)/, '$1 $2');
}

/** Krediyi formatlar */
export function formatCredits(credits: number): string {
  return `${credits} Kredi`;
}

/** Saat aralığını formatlar */
export function formatTimeRange(startTime: string, endTime: string): string {
  return `${formatTimeSpan(startTime)} - ${formatTimeSpan(endTime)}`;
}

// ═══════════════════════════════════════════════════════════════
// FILE DOWNLOAD HELPERS
// ═══════════════════════════════════════════════════════════════

/**
 * Dosya indirme yardımcı fonksiyonu
 * Geçici bir link oluşturarak dosya indirir
 */
export function downloadFile(content: string, fileName: string, mimeType: string): void {
  // CSV dosyaları için UTF-8 BOM ekle (Excel Türkçe karakter desteği)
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
