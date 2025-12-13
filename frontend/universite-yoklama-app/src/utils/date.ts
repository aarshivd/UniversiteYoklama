import { format, parseISO, isToday, isFuture, differenceInMinutes } from 'date-fns';
import { tr } from 'date-fns/locale';

export const getDayOfWeekName = (dayOfWeek: number): string => {
  const days = [
    '',
    'Pazartesi',
    'SalÄ±', 
    'Ã‡arÅŸamba',
    'PerÅŸembe',
    'Cuma',
    'Cumartesi',
    'Pazar'
  ];
  return days[dayOfWeek] || 'Bilinmiyor';
};

export const isSessionActive = (endTime: string): boolean => {
  return isFuture(parseISO(endTime));
};

export const getTimeRemaining = (endTime: string): number => {
  return differenceInMinutes(parseISO(endTime), new Date());
};

export const isCourseTimeNow = (dayOfWeek: number, startTime: string, endTime: string): boolean => {
  const now = new Date();
  const currentDay = now.getDay() === 0 ? 7 : now.getDay(); // Pazar = 7
  const currentTime = format(now, 'HH:mm');
  
  return currentDay === dayOfWeek && 
         currentTime >= startTime.substring(0, 5) && 
         currentTime <= endTime.substring(0, 5);
};

// Date formatting functions - date.ts dosyasÄ±na eklenecek

/**
 * Tarih nesnesini veya ISO string'ini TÃ¼rkÃ§e formatta gÃ¶sterir
 * @param date - Date nesnesi veya ISO date string
 * @returns FormatlanmÄ±ÅŸ tarih string'i (Ã¶rn: "15 AralÄ±k 2024")
 */
export const formatDate = (date: Date | string): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'd MMMM yyyy', { locale: tr });
  } catch (error) {
    console.error('Date formatting error:', error);
    return '';
  }
};

/**
 * Tarih nesnesini veya ISO string'ini saat formatÄ±nda gÃ¶sterir
 * @param date - Date nesnesi veya ISO date string
 * @returns FormatlanmÄ±ÅŸ saat string'i (Ã¶rn: "14:30")
 */
export const formatTime = (date: Date | string | null | undefined): string => {
  if (!date) return '';
  let dateObj: Date;
  if (typeof date === 'string') {
    if (date.trim() === '') return '';
    // Handle time-only strings like '10:00:00'
    if (/^\d{2}:\d{2}(:\d{2})?$/.test(date.trim())) {
      // Combine with today's date
      const today = new Date();
      const [h, m, s] = date.split(':');
      dateObj = new Date(today.getFullYear(), today.getMonth(), today.getDate(), Number(h), Number(m), Number(s || '0'));
    } else {
      dateObj = parseISO(date);
    }
  } else {
    dateObj = date;
  }
  if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) {
    console.warn('formatTime: Invalid date value', date);
    return '';
  }
  try {
    return format(dateObj, 'HH:mm');
  } catch (error) {
    console.error('Time formatting error:', error);
    return '';
  }
};

/**
 * Tarih ve saati birlikte formatlar
 * @param date - Date nesnesi veya ISO date string
 * @returns FormatlanmÄ±ÅŸ tarih ve saat string'i (Ã¶rn: "15 AralÄ±k 2024 14:30")
 */
export const formatDateTime = (date: Date | string): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'd MMMM yyyy HH:mm', { locale: tr });
  } catch (error) {
    console.error('DateTime formatting error:', error);
    return '';
  }
};

/**
 * KÄ±sa tarih formatÄ±
 * @param date - Date nesnesi veya ISO date string
 * @returns KÄ±sa formatlanmÄ±ÅŸ tarih (Ã¶rn: "15.12.2024")
 */
export const formatShortDate = (date: Date | string): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'dd.MM.yyyy');
  } catch (error) {
    console.error('Short date formatting error:', error);
    return '';
  }
};

/**
 * Tarih aralÄ±ÄŸÄ±nÄ± formatlar
 * @param startDate - BaÅŸlangÄ±Ã§ tarihi
 * @param endDate - BitiÅŸ tarihi
 * @returns FormatlanmÄ±ÅŸ tarih aralÄ±ÄŸÄ±
 */
export const formatDateRange = (startDate: Date | string, endDate: Date | string): string => {
  try {
    const start = formatDate(startDate);
    const end = formatDate(endDate);
    return `${start} - ${end}`;
  } catch (error) {
    console.error('Date range formatting error:', error);
    return '';
  }
};