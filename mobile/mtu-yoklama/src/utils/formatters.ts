import { format, parseISO } from 'date-fns';
import { tr } from 'date-fns/locale';

/**
 * API'den gelen datetime string'ini güvenli parse eder.
 * Backend UtcDateTimeConverter eklendikten sonra Z suffix garanti edilir;
 * defansif olarak Z/offset yoksa UTC varsay (Türkiye dışı timezone'da hardcoded
 * +03:00 yanlış olurdu — settingsStore offsetString'i caller iletsin isterse).
 */
export function parseApiDate(dateStr: string, offsetString = 'Z'): Date {
  if (dateStr && !dateStr.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(dateStr)) {
    return new Date(dateStr + offsetString);
  }
  return new Date(dateStr);
}

export function formatDate(dateStr: string, timeZone = 'Europe/Istanbul'): string {
  const d = parseApiDate(dateStr);
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone,
  }).format(d);
}

export function formatTime(dateStr: string, timeZone = 'Europe/Istanbul'): string {
  const d = parseApiDate(dateStr);
  return new Intl.DateTimeFormat('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(d);
}

/**
 * Göreli zamanı formatlar ("şimdi", "5 dakika önce", "2 saat önce"...).
 * Backend UTC timestamp ile şu anki UTC arasındaki fark — timezone'dan bağımsız.
 */
export function formatRelativeTime(dateStr: string): string {
  const d = parseApiDate(dateStr);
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
  return formatDate(dateStr);
}

export function formatDistance(meters: number): string {
  return meters >= 1000
    ? `${(meters / 1000).toFixed(1)} km`
    : `${Math.round(meters)} m`;
}

export function formatPercentage(value: number): string {
  return `%${Math.round(value)}`;
}
