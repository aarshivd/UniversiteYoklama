// ═══════════════════════════════════════════════════════════════
// DATE UTILITIES
// MTÜ Yoklama Sistemi - Tarih Hesaplamaları ve Oturum Mantığı
// ═══════════════════════════════════════════════════════════════

import {
  parseISO,
  isValid,
  isFuture,
  isPast,
  isToday,
  isBefore,
  isAfter,
  isWithinInterval,
  differenceInMinutes,
  differenceInHours,
  differenceInDays,
  differenceInSeconds,
  addMinutes,
  addHours,
  addDays,
  subMinutes,
  subHours,
  subDays,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  format,
  getDay,
  set,
} from 'date-fns';
import { tr, enUS, ar, fr } from 'date-fns/locale';
import { getFromStorage } from './helpers';
import { STORAGE_KEYS, DAYS_OF_WEEK } from './constants';

export const getCurrentDateFnsLocale = () => {
  const lang = getFromStorage<string>(STORAGE_KEYS.LANGUAGE, 'tr');
  switch (lang) {
    case 'en': return enUS;
    case 'ar': return ar;
    case 'fr': return fr;
    default: return tr;
  }
};

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export type DateInput = Date | string | number;

export interface TimeRange {
  start: Date;
  end: Date;
}

export interface SessionTimeInfo {
  isActive: boolean;
  isUpcoming: boolean;
  isPast: boolean;
  remainingMinutes: number;
  remainingSeconds: number;
  progress: number;
}

// ═══════════════════════════════════════════════════════════════
// LOCAL DATE STRING
// ═══════════════════════════════════════════════════════════════

/**
 * Lokal saat diliminde YYYY-MM-DD formatında tarih string'i döndürür.
 * toISOString().split('T')[0] yerine kullanılmalı — toISOString UTC döndürür
 * ve gece yarısı ile 03:00 arası yanlış tarih verir (Türkiye UTC+3).
 */
export function getLocalDateString(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

// ═══════════════════════════════════════════════════════════════
// PARSING & VALIDATION
// ═══════════════════════════════════════════════════════════════

/**
 * Herhangi bir tarih girdisini Date nesnesine çevirir
 * @param input - Date, ISO string veya timestamp
 */
export function parseDate(input: DateInput): Date {
  if (input instanceof Date) return input;
  if (typeof input === 'number') return new Date(input);
  return parseISO(input);
}

/**
 * Tarihin geçerli olup olmadığını kontrol eder
 */
export function isValidDate(input: DateInput): boolean {
  const date = parseDate(input);
  return isValid(date);
}

/**
 * Saat string'ini ("HH:mm" veya "HH:mm:ss") bugünün tarihiyle birleştirir
 * @param timeString - "08:30" veya "08:30:00" formatında saat
 * @param baseDate - Temel tarih (varsayılan: bugün)
 */
export function parseTimeString(timeString: string, baseDate: Date = new Date()): Date {
  const parts = timeString.split(':');
  const hours = parseInt(parts[0] ?? '0', 10);
  const minutes = parseInt(parts[1] ?? '0', 10);
  const seconds = parseInt(parts[2] ?? '0', 10);

  return set(baseDate, { hours, minutes, seconds, milliseconds: 0 });
}

// ═══════════════════════════════════════════════════════════════
// DATE COMPARISONS
// ═══════════════════════════════════════════════════════════════

/**
 * Tarihin bugün olup olmadığını kontrol eder
 */
export function checkIsToday(input: DateInput): boolean {
  return isToday(parseDate(input));
}

/**
 * Tarihin gelecekte olup olmadığını kontrol eder
 */
export function checkIsFuture(input: DateInput): boolean {
  return isFuture(parseDate(input));
}

/**
 * Tarihin geçmişte olup olmadığını kontrol eder
 */
export function checkIsPast(input: DateInput): boolean {
  return isPast(parseDate(input));
}

/**
 * İlk tarihin ikinciden önce olup olmadığını kontrol eder
 */
export function checkIsBefore(date1: DateInput, date2: DateInput): boolean {
  return isBefore(parseDate(date1), parseDate(date2));
}

/**
 * İlk tarihin ikinciden sonra olup olmadığını kontrol eder
 */
export function checkIsAfter(date1: DateInput, date2: DateInput): boolean {
  return isAfter(parseDate(date1), parseDate(date2));
}

/**
 * Tarihin belirtilen aralıkta olup olmadığını kontrol eder
 */
export function isDateInRange(date: DateInput, start: DateInput, end: DateInput): boolean {
  return isWithinInterval(parseDate(date), {
    start: parseDate(start),
    end: parseDate(end),
  });
}

// ═══════════════════════════════════════════════════════════════
// DIFFERENCE CALCULATIONS
// ═══════════════════════════════════════════════════════════════

/**
 * İki tarih arasındaki saniye farkını hesaplar
 */
export function getSecondsDiff(date1: DateInput, date2: DateInput): number {
  return differenceInSeconds(parseDate(date1), parseDate(date2));
}

/**
 * İki tarih arasındaki dakika farkını hesaplar
 */
export function getMinutesDiff(date1: DateInput, date2: DateInput): number {
  return differenceInMinutes(parseDate(date1), parseDate(date2));
}

/**
 * İki tarih arasındaki saat farkını hesaplar
 */
export function getHoursDiff(date1: DateInput, date2: DateInput): number {
  return differenceInHours(parseDate(date1), parseDate(date2));
}

/**
 * İki tarih arasındaki gün farkını hesaplar
 */
export function getDaysDiff(date1: DateInput, date2: DateInput): number {
  return differenceInDays(parseDate(date1), parseDate(date2));
}

// ═══════════════════════════════════════════════════════════════
// DATE MANIPULATION
// ═══════════════════════════════════════════════════════════════

/**
 * Tarihe dakika ekler
 */
export function addMinutesToDate(date: DateInput, minutes: number): Date {
  return addMinutes(parseDate(date), minutes);
}

/**
 * Tarihe saat ekler
 */
export function addHoursToDate(date: DateInput, hours: number): Date {
  return addHours(parseDate(date), hours);
}

/**
 * Tarihe gün ekler
 */
export function addDaysToDate(date: DateInput, days: number): Date {
  return addDays(parseDate(date), days);
}

/**
 * Tarihten dakika çıkarır
 */
export function subtractMinutesFromDate(date: DateInput, minutes: number): Date {
  return subMinutes(parseDate(date), minutes);
}

/**
 * Tarihten saat çıkarır
 */
export function subtractHoursFromDate(date: DateInput, hours: number): Date {
  return subHours(parseDate(date), hours);
}

/**
 * Tarihten gün çıkarır
 */
export function subtractDaysFromDate(date: DateInput, days: number): Date {
  return subDays(parseDate(date), days);
}

/**
 * Günün başlangıcını döndürür (00:00:00)
 */
export function getStartOfDay(date: DateInput): Date {
  return startOfDay(parseDate(date));
}

/**
 * Günün sonunu döndürür (23:59:59)
 */
export function getEndOfDay(date: DateInput): Date {
  return endOfDay(parseDate(date));
}

/**
 * Haftanın başlangıcını döndürür (Pazartesi)
 */
export function getStartOfWeek(date: DateInput): Date {
  return startOfWeek(parseDate(date), { weekStartsOn: 1, locale: tr });
}

/**
 * Haftanın sonunu döndürür (Pazar)
 */
export function getEndOfWeek(date: DateInput): Date {
  return endOfWeek(parseDate(date), { weekStartsOn: 1, locale: tr });
}

// ═══════════════════════════════════════════════════════════════
// DAY OF WEEK
// ═══════════════════════════════════════════════════════════════

/**
 * Tarihin haftanın hangi günü olduğunu döndürür (1=Pazartesi, 7=Pazar)
 */
export function getDayOfWeek(date: DateInput): number {
  const jsDay = getDay(parseDate(date)); // 0=Pazar, 6=Cumartesi
  return jsDay === 0 ? 7 : jsDay;
}

/**
 * Gün numarasından gün adını döndürür
 * @param dayOfWeek - 1=Pazartesi, 7=Pazar (veya 0=Pazar backend formatı)
 */
export function getDayOfWeekName(dayOfWeek: number): string {
  // Backend 0=Pazar, 1=Pazartesi formatı kullanıyor olabilir
  const day = DAYS_OF_WEEK.find((d) => d.value === dayOfWeek);
  if (day) return day.label;

  // 1-7 formatı için (1=Pazartesi)
  const alternateDay = DAYS_OF_WEEK.find((d) =>
    dayOfWeek === 7 ? d.value === 0 : d.value === dayOfWeek
  );
  return alternateDay?.label ?? 'Bilinmiyor';
}

/**
 * Bugünün haftanın hangi günü olduğunu döndürür (1=Pazartesi)
 */
export function getCurrentDayOfWeek(): number {
  return getDayOfWeek(new Date());
}

// ═══════════════════════════════════════════════════════════════
// SESSION & COURSE TIME UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Oturumun aktif olup olmadığını kontrol eder
 * @param endTime - Oturum bitiş zamanı (ISO string veya "HH:mm:ss")
 */
export function isSessionActive(endTime: string): boolean {
  // ISO string mi yoksa sadece saat mi?
  if (endTime.includes('T') || endTime.includes('-')) {
    return isFuture(parseISO(endTime));
  }
  // Sadece saat formatı
  const endDateTime = parseTimeString(endTime);
  return isFuture(endDateTime);
}

/**
 * Oturuma kalan süreyi dakika olarak döndürür
 * @param endTime - Oturum bitiş zamanı
 */
export function getTimeRemaining(endTime: string): number {
  const endDateTime = endTime.includes('T') || endTime.includes('-')
    ? parseISO(endTime)
    : parseTimeString(endTime);
  return differenceInMinutes(endDateTime, new Date());
}

/**
 * Oturuma kalan süreyi saniye olarak döndürür
 */
export function getTimeRemainingSeconds(endTime: string): number {
  const endDateTime = endTime.includes('T') || endTime.includes('-')
    ? parseISO(endTime)
    : parseTimeString(endTime);
  return differenceInSeconds(endDateTime, new Date());
}

/**
 * Dersin şu anda aktif olup olmadığını kontrol eder
 * @param dayOfWeek - Haftanın günü (1=Pazartesi veya 0=Pazar formatı)
 * @param startTime - Başlangıç saati ("HH:mm" veya "HH:mm:ss")
 * @param endTime - Bitiş saati ("HH:mm" veya "HH:mm:ss")
 */
export function isCourseTimeNow(
  dayOfWeek: number,
  startTime: string,
  endTime: string
): boolean {
  const now = new Date();

  // Gün kontrolü
  const currentDay = getDayOfWeek(now);
  // dayOfWeek 0=Pazar formatında gelebilir
  const targetDay = dayOfWeek === 0 ? 7 : dayOfWeek;

  if (currentDay !== targetDay) return false;

  // Saat kontrolü
  const currentTimeStr = format(now, 'HH:mm:ss');
  const start = startTime.length === 5 ? startTime + ':00' : startTime;
  const end = endTime.length === 5 ? endTime + ':00' : endTime;

  return currentTimeStr >= start && currentTimeStr <= end;
}

/**
 * Oturum hakkında detaylı zaman bilgisi döndürür
 */
export function getSessionTimeInfo(
  startTime: string,
  endTime: string,
  sessionDate?: string
): SessionTimeInfo {
  const now = new Date();
  const baseDate = sessionDate ? parseISO(sessionDate) : now;

  const startDateTime = parseTimeString(startTime, baseDate);
  const endDateTime = parseTimeString(endTime, baseDate);

  const isActive = now >= startDateTime && now <= endDateTime;
  const isUpcoming = now < startDateTime;
  const isPastSession = now > endDateTime;

  const totalMinutes = differenceInMinutes(endDateTime, startDateTime);
  const elapsedMinutes = isActive ? differenceInMinutes(now, startDateTime) : 0;
  const remainingMinutes = isActive
    ? differenceInMinutes(endDateTime, now)
    : isUpcoming
      ? differenceInMinutes(startDateTime, now)
      : 0;
  const remainingSeconds = isActive
    ? differenceInSeconds(endDateTime, now)
    : isUpcoming
      ? differenceInSeconds(startDateTime, now)
      : 0;

  const progress = isActive && totalMinutes > 0
    ? Math.min(100, (elapsedMinutes / totalMinutes) * 100)
    : isPastSession
      ? 100
      : 0;

  return {
    isActive,
    isUpcoming,
    isPast: isPastSession,
    remainingMinutes,
    remainingSeconds,
    progress,
  };
}

// ═══════════════════════════════════════════════════════════════
// COUNTDOWN & DISPLAY UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Saniyeyi "MM:SS" formatına çevirir
 */
export function formatSecondsToMMSS(totalSeconds: number): string {
  if (totalSeconds <= 0) return '00:00';
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Saniyeyi "HH:MM:SS" formatına çevirir
 */
export function formatSecondsToHHMMSS(totalSeconds: number): string {
  if (totalSeconds <= 0) return '00:00:00';
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Kalan süreyi okunabilir formatta döndürür
 * Örnek: "5 dakika", "2 saat 30 dakika", "3 gün"
 */
export function formatRemainingTime(targetDate: DateInput): string {
  const target = parseDate(targetDate);
  const now = new Date();

  if (isPast(target)) return 'Süre doldu';

  const diffSeconds = differenceInSeconds(target, now);
  const diffMinutes = differenceInMinutes(target, now);
  const diffHours = differenceInHours(target, now);
  const diffDays = differenceInDays(target, now);

  if (diffSeconds < 60) return `${diffSeconds} saniye`;
  if (diffMinutes < 60) return `${diffMinutes} dakika`;
  if (diffHours < 24) {
    const remainingMinutes = diffMinutes % 60;
    return remainingMinutes > 0
      ? `${diffHours} saat ${remainingMinutes} dakika`
      : `${diffHours} saat`;
  }
  return `${diffDays} gün`;
}

// ═══════════════════════════════════════════════════════════════
// ATTENDANCE & DEADLINE UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Mazeret son tarihinin geçip geçmediğini kontrol eder
 */
export function isExcuseDeadlinePassed(deadline: DateInput): boolean {
  return isPast(parseDate(deadline));
}

/**
 * Mazeret için kalan gün sayısını hesaplar
 */
export function getExcuseRemainingDays(deadline: DateInput): number {
  const deadlineDate = parseDate(deadline);
  if (isPast(deadlineDate)) return 0;
  return differenceInDays(deadlineDate, new Date());
}

/**
 * Belirtilen süre içinde yoklama alınıp alınamayacağını kontrol eder
 * @param sessionEndTime - Oturum bitiş zamanı
 * @param windowMinutes - Yoklama penceresi (dakika)
 */
export function isWithinAttendanceWindow(
  sessionEndTime: string,
  windowMinutes: number = 15
): boolean {
  const endDateTime = parseTimeString(sessionEndTime);
  const windowEnd = addMinutes(endDateTime, windowMinutes);
  const now = new Date();

  return now <= windowEnd;
}

// ═══════════════════════════════════════════════════════════════
// WEEK RANGE
// ═══════════════════════════════════════════════════════════════

/**
 * Mevcut haftanın tarih aralığını döndürür
 */
export function getCurrentWeekRange(): TimeRange {
  const now = new Date();
  return {
    start: getStartOfWeek(now),
    end: getEndOfWeek(now),
  };
}

/**
 * Belirtilen tarihin bulunduğu haftanın tarih aralığını döndürür
 */
export function getWeekRangeForDate(date: DateInput): TimeRange {
  const d = parseDate(date);
  return {
    start: getStartOfWeek(d),
    end: getEndOfWeek(d),
  };
}
