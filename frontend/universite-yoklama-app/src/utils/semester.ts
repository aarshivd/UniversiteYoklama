import { differenceInCalendarDays } from 'date-fns';

export interface SemesterDateRange {
  startDate: string | Date;
  endDate: string | Date;
}

export function calculateSemesterWeeks(semester?: SemesterDateRange | null): number {
  if (!semester?.startDate || !semester?.endDate) return 0;
  const start = new Date(semester.startDate);
  const end = new Date(semester.endDate);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
  const days = differenceInCalendarDays(end, start) + 1;
  if (days <= 0) return 0;
  return Math.max(1, Math.ceil(days / 7));
}
