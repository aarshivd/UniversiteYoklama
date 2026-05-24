
import type { SingleSession } from '@/types/course.types';
import type { ExamType } from '@/types/exam.types';

export type ViewMode = 'list' | 'schedule';

export interface StudentCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  teacherId: number;
  teacherName: string;
  departmentName?: string;
  schedule?: CourseScheduleItem[];
  singleSessions?: SingleSession[];
  scheduleSummary: string;
  totalSessionCount: number;
}

export interface CourseScheduleItem {
  dayOfWeek: number;
  dayName: string;
  startTime: string;
  endTime: string;
  classroomName: string;
  buildingName: string;
  sessionType: string;
}

export interface StudentCalendarSession {
  id: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  classroomName: string;
  buildingName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  sessionType: string;
  isOneTime?: boolean;
  isExam?: boolean;
  examType?: ExamType;
  examTypeLabel?: string;
  date?: string;
  notes?: string;
  hasOverride?: boolean;
  isCancelled?: boolean;
  overrideClassroomName?: string | null;
  overrideBuildingName?: string | null;
  overrideStartTime?: string | null;
  overrideEndTime?: string | null;
  overrideTeacherId?: number | null;
  overrideTeacherName?: string | null;
  overrideNotes?: string | null;
  canCheckIn?: boolean;
}

export const DAYS_OF_WEEK = [
  { value: 1, label: 'Pazartesi', shortLabel: 'Pzt' },
  { value: 2, label: 'Sal\u0131', shortLabel: 'Sal' },
  { value: 3, label: '\u00c7ar\u015famba', shortLabel: '\u00c7ar' },
  { value: 4, label: 'Per\u015fembe', shortLabel: 'Per' },
  { value: 5, label: 'Cuma', shortLabel: 'Cum' },
  { value: 6, label: 'Cumartesi', shortLabel: 'Cmt' },
  { value: 0, label: 'Pazar', shortLabel: 'Paz' },
];

export const TIME_SLOTS = Array.from({ length: 13 }, (_, i) => ({
  hour: i + 8,
  label: `${(i + 8).toString().padStart(2, '0')}:00`,
}));

export const SESSION_TYPE_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  Theoretical: { bg: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20', border: 'border-mtu-turquoise-300 dark:border-mtu-turquoise-500/40', text: 'text-mtu-turquoise-700 dark:text-mtu-turquoise-400' },
  Practical: { bg: 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20', border: 'border-mtu-orange-300 dark:border-mtu-orange-500/40', text: 'text-mtu-orange-700 dark:text-mtu-orange-400' },
  Exam: { bg: 'bg-red-100 dark:bg-red-500/20', border: 'border-red-300 dark:border-red-500/40', text: 'text-red-700 dark:text-red-400' },
};

