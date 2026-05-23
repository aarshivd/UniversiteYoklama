import { useMemo } from 'react';
import { useExams } from './useExams';
import { useCurrentSemester } from './useCurrentSemester';
import type { ExamSession } from '@services/api/examApi';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export function useUpcomingExamsStudent(windowHours: number = 24) {
  const { currentSemester } = useCurrentSemester();
  const { data: exams = [], isLoading, refetch } = useExams(currentSemester?.id);

  const upcoming = useMemo<ExamSession[]>(() => {
    const now = Date.now();
    const windowEnd = now + windowHours * HOUR_MS;
    return exams
      .filter((e) => {
        const t = new Date(e.startDateTime).getTime();
        return t >= now && t <= windowEnd;
      })
      .sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());
  }, [exams, windowHours]);

  const next = upcoming[0] ?? null;

  const futureExams = useMemo<ExamSession[]>(() => {
    const now = Date.now();
    return exams
      .filter((e) => new Date(e.startDateTime).getTime() >= now)
      .sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());
  }, [exams]);

  return {
    upcoming,
    next,
    futureExams,
    isLoading,
    refetch,
  };
}

export const examReminderWindowMs = {
  dayBefore: DAY_MS,
  twoHoursBefore: 2 * HOUR_MS,
};
