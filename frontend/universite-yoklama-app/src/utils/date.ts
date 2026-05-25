import { getNow } from '@/utils/timeUtils';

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



export function getLocalDateString(date: Date = getNow()): string {
  return format(date, 'yyyy-MM-dd');
}



export function parseDate(input: DateInput): Date {
  if (input instanceof Date) return input;
  if (typeof input === 'number') return new Date(input);
  return parseISO(input);
}


export function isValidDate(input: DateInput): boolean {
  const date = parseDate(input);
  return isValid(date);
}


export function parseTimeString(timeString: string, baseDate: Date = getNow()): Date {
  const parts = timeString.split(':');
  const hours = parseInt(parts[0] ?? '0', 10);
  const minutes = parseInt(parts[1] ?? '0', 10);
  const seconds = parseInt(parts[2] ?? '0', 10);

  return set(baseDate, { hours, minutes, seconds, milliseconds: 0 });
}



export function checkIsToday(input: DateInput): boolean {
  return isToday(parseDate(input));
}


export function checkIsFuture(input: DateInput): boolean {
  return isFuture(parseDate(input));
}


export function checkIsPast(input: DateInput): boolean {
  return isPast(parseDate(input));
}


export function checkIsBefore(date1: DateInput, date2: DateInput): boolean {
  return isBefore(parseDate(date1), parseDate(date2));
}


export function checkIsAfter(date1: DateInput, date2: DateInput): boolean {
  return isAfter(parseDate(date1), parseDate(date2));
}


export function isDateInRange(date: DateInput, start: DateInput, end: DateInput): boolean {
  return isWithinInterval(parseDate(date), {
    start: parseDate(start),
    end: parseDate(end),
  });
}



export function getSecondsDiff(date1: DateInput, date2: DateInput): number {
  return differenceInSeconds(parseDate(date1), parseDate(date2));
}


export function getMinutesDiff(date1: DateInput, date2: DateInput): number {
  return differenceInMinutes(parseDate(date1), parseDate(date2));
}


export function getHoursDiff(date1: DateInput, date2: DateInput): number {
  return differenceInHours(parseDate(date1), parseDate(date2));
}


export function getDaysDiff(date1: DateInput, date2: DateInput): number {
  return differenceInDays(parseDate(date1), parseDate(date2));
}



export function addMinutesToDate(date: DateInput, minutes: number): Date {
  return addMinutes(parseDate(date), minutes);
}


export function addHoursToDate(date: DateInput, hours: number): Date {
  return addHours(parseDate(date), hours);
}


export function addDaysToDate(date: DateInput, days: number): Date {
  return addDays(parseDate(date), days);
}


export function subtractMinutesFromDate(date: DateInput, minutes: number): Date {
  return subMinutes(parseDate(date), minutes);
}


export function subtractHoursFromDate(date: DateInput, hours: number): Date {
  return subHours(parseDate(date), hours);
}


export function subtractDaysFromDate(date: DateInput, days: number): Date {
  return subDays(parseDate(date), days);
}


export function getStartOfDay(date: DateInput): Date {
  return startOfDay(parseDate(date));
}


export function getEndOfDay(date: DateInput): Date {
  return endOfDay(parseDate(date));
}


export function getStartOfWeek(date: DateInput): Date {
  return startOfWeek(parseDate(date), { weekStartsOn: 1, locale: tr });
}


export function getEndOfWeek(date: DateInput): Date {
  return endOfWeek(parseDate(date), { weekStartsOn: 1, locale: tr });
}



export function getDayOfWeek(date: DateInput): number {
  const jsDay = getDay(parseDate(date));
  return jsDay === 0 ? 7 : jsDay;
}


export function getDayOfWeekName(dayOfWeek: number): string {
  const day = DAYS_OF_WEEK.find((d) => d.value === dayOfWeek);
  if (day) return day.label;

  const alternateDay = DAYS_OF_WEEK.find((d) =>
    dayOfWeek === 7 ? d.value === 0 : d.value === dayOfWeek
  );
  return alternateDay?.label ?? 'Bilinmiyor';
}


export function getCurrentDayOfWeek(): number {
  return getDayOfWeek(getNow());
}



export function isSessionActive(endTime: string): boolean {
  if (endTime.includes('T') || endTime.includes('-')) {
    return isFuture(parseISO(endTime));
  }
  const endDateTime = parseTimeString(endTime);
  return isFuture(endDateTime);
}


export function getTimeRemaining(endTime: string): number {
  const endDateTime = endTime.includes('T') || endTime.includes('-')
    ? parseISO(endTime)
    : parseTimeString(endTime);
  return differenceInMinutes(endDateTime, getNow());
}


export function getTimeRemainingSeconds(endTime: string): number {
  const endDateTime = endTime.includes('T') || endTime.includes('-')
    ? parseISO(endTime)
    : parseTimeString(endTime);
  return differenceInSeconds(endDateTime, getNow());
}


export function isCourseTimeNow(
  dayOfWeek: number,
  startTime: string,
  endTime: string
): boolean {
  const now = getNow();

  const currentDay = getDayOfWeek(now);
  const targetDay = dayOfWeek === 0 ? 7 : dayOfWeek;

  if (currentDay !== targetDay) return false;

  const currentTimeStr = format(now, 'HH:mm:ss');
  const start = startTime.length === 5 ? startTime + ':00' : startTime;
  const end = endTime.length === 5 ? endTime + ':00' : endTime;

  return currentTimeStr >= start && currentTimeStr <= end;
}


export function getSessionTimeInfo(
  startTime: string,
  endTime: string,
  sessionDate?: string
): SessionTimeInfo {
  const now = getNow();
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



export function formatSecondsToMMSS(totalSeconds: number): string {
  if (totalSeconds <= 0) return '00:00';
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}


export function formatSecondsToHHMMSS(totalSeconds: number): string {
  if (totalSeconds <= 0) return '00:00:00';
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}


export function formatRemainingTime(targetDate: DateInput): string {
  const target = parseDate(targetDate);
  const now = getNow();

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



export function isExcuseDeadlinePassed(deadline: DateInput): boolean {
  return isPast(parseDate(deadline));
}


export function getExcuseRemainingDays(deadline: DateInput): number {
  const deadlineDate = parseDate(deadline);
  if (isPast(deadlineDate)) return 0;
  return differenceInDays(deadlineDate, getNow());
}


export function isWithinAttendanceWindow(
  sessionEndTime: string,
  windowMinutes: number = 15
): boolean {
  const endDateTime = parseTimeString(sessionEndTime);
  const windowEnd = addMinutes(endDateTime, windowMinutes);
  const now = getNow();

  return now <= windowEnd;
}



export function getCurrentWeekRange(): TimeRange {
  const now = getNow();
  return {
    start: getStartOfWeek(now),
    end: getEndOfWeek(now),
  };
}


export function getWeekRangeForDate(date: DateInput): TimeRange {
  const d = parseDate(date);
  return {
    start: getStartOfWeek(d),
    end: getEndOfWeek(d),
  };
}

