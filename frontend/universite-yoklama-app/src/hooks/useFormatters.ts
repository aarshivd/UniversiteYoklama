import { useTimezone } from '@/contexts/TimezoneContext';
import {
  formatDate,
  formatDateTime,
  formatTime,
  formatDateLong,
  formatWeekday,
  formatRelativeTime,
} from '@/utils/formatters';


export function useFormatters() {
  const { ianaId, parseApiDate } = useTimezone();
  return {
    parseApiDate,
    formatDate: (d: Date | string, opts?: Intl.DateTimeFormatOptions) =>
      formatDate(d, opts, ianaId),
    formatDateTime: (d: Date | string) => formatDateTime(d, ianaId),
    formatTime: (d: Date | string) => formatTime(d, ianaId),
    formatDateLong: (d: Date | string) => formatDateLong(d, ianaId),
    formatWeekday: (d: Date | string) => formatWeekday(d, ianaId),
    formatRelativeTime: (d: Date | string) => formatRelativeTime(d, ianaId),
  };
}

