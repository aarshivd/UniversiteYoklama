// MyCourses Page Types

import type { SingleSession } from '@/types/course.types';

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
  date?: string;
  notes?: string;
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
  Theoretical: { bg: 'bg-blue-500/20', border: 'border-blue-500/50', text: 'text-blue-400' },
  Practical: { bg: 'bg-orange-500/20', border: 'border-orange-500/50', text: 'text-orange-400' },
};
