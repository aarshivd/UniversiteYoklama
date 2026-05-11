import type { Semester } from '@/types/semester.types';
import type { ExamType } from '@/types/exam.types';
import { EXAM_TYPE_LABELS } from '@/types/exam.types';

export interface ExamWeekInfo {
  isExamWeek: boolean;
  examType: ExamType | null;
  examTypeLabel: string | null;
}

const NO_EXAM: ExamWeekInfo = { isExamWeek: false, examType: null, examTypeLabel: null };

function toDateOnly(d: Date | string): number {
  const date = typeof d === 'string' ? new Date(d) : d;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}


export function getExamWeekInfo(date: Date | string, semester: Semester | null | undefined): ExamWeekInfo {
  if (!semester) return NO_EXAM;

  const target = toDateOnly(date);

  const ranges: { type: ExamType; start?: string; end?: string }[] = [
    { type: 'Midterm', start: semester.midtermStartDate, end: semester.midtermEndDate },
    { type: 'Final', start: semester.finalStartDate, end: semester.finalEndDate },
    { type: 'Makeup', start: semester.makeupStartDate, end: semester.makeupEndDate },
  ];

  for (const range of ranges) {
    if (!range.start || !range.end) continue;
    const start = toDateOnly(range.start);
    const end = toDateOnly(range.end);
    if (target >= start && target <= end) {
      return {
        isExamWeek: true,
        examType: range.type,
        examTypeLabel: EXAM_TYPE_LABELS[range.type],
      };
    }
  }

  return NO_EXAM;
}


export function isWeekExamWeek(weekStart: Date, weekEnd: Date, semester: Semester | null | undefined): ExamWeekInfo {
  if (!semester) return NO_EXAM;

  const current = new Date(weekStart);
  while (current <= weekEnd) {
    const info = getExamWeekInfo(current, semester);
    if (info.isExamWeek) return info;
    current.setDate(current.getDate() + 1);
  }

  return NO_EXAM;
}

