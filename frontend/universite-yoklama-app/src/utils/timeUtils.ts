import { toZonedTime } from 'date-fns-tz';

export const TR_TIMEZONE = 'Europe/Istanbul';

export function getNow(): Date {
  return toZonedTime(new Date(), TR_TIMEZONE);
}

export function toTurkeyTime(date: Date | string | number): Date {
  return toZonedTime(new Date(date), TR_TIMEZONE);
}
