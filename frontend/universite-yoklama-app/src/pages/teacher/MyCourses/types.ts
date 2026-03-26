// Teacher MyCourses Types

import type { Course, SessionTemplate, CourseType } from '@/types/course.types';
import type { ExamType } from '@/types/exam.types';
export type { TeacherCourseStatus } from '@/types/attendance.types';

export type FilterStatus = 'all' | 'active' | 'risk';
export type SortBy = 'name' | 'code' | 'students' | 'attendance';
export type ViewMode = 'list' | 'schedule';

export interface TeacherCourse extends Course {
  // Extended properties from TeacherCourseStatus API
  hasActiveSession: boolean;
  activeSessionId?: number;
  todaySessionCount: number;
  completedSessionCount: number;
  // Statistics - populated from attendance data
  averageAttendance: number;
  riskStudentsCount: number;
  lastSessionDate?: string;
  nextSessionDate?: string;
}

export interface TeacherCalendarSession {
  id: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  studentCount: number;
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
}

export interface CourseFilters {
  search: string;
  status: FilterStatus;
  courseType: CourseType | 'all';
  sortBy: SortBy;
  sortOrder: 'asc' | 'desc';
}

export interface CourseStatsSummary {
  totalCourses: number;
  totalStudents: number;
  activeCourses: number;
  coursesWithRisk: number;
  averageAttendance: number;
}

export interface ScheduleDay {
  dayOfWeek: number;
  dayName: string;
  sessions: SessionTemplate[];
}

// Day names in Turkish
export const dayNames: Record<number, string> = {
  0: 'Pazar',
  1: 'Pazartesi',
  2: 'Salı',
  3: 'Çarşamba',
  4: 'Perşembe',
  5: 'Cuma',
  6: 'Cumartesi',
};

export const dayShortNames: Record<number, string> = {
  0: 'Paz',
  1: 'Pzt',
  2: 'Sal',
  3: 'Çar',
  4: 'Per',
  5: 'Cum',
  6: 'Cmt',
};

// Calendar constants
export const DAYS_OF_WEEK = [
  { value: 1, label: 'Pazartesi', shortLabel: 'Pzt' },
  { value: 2, label: 'Salı', shortLabel: 'Sal' },
  { value: 3, label: 'Çarşamba', shortLabel: 'Çar' },
  { value: 4, label: 'Perşembe', shortLabel: 'Per' },
  { value: 5, label: 'Cuma', shortLabel: 'Cum' },
  { value: 6, label: 'Cumartesi', shortLabel: 'Cmt' },
  { value: 0, label: 'Pazar', shortLabel: 'Paz' },
];

export const TIME_SLOTS = Array.from({ length: 13 }, (_, i) => ({
  hour: i + 8,
  label: `${(i + 8).toString().padStart(2, '0')}:00`,
}));

// Week navigation helpers
const TURKISH_MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const TURKISH_SHORT_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

export interface WeekRange {
  start: Date;
  end: Date;
  label: string;
  dayDates: string[]; // "3 Mar" format, indexed by DAYS_OF_WEEK order
}

export function getWeekRange(offset: number): WeekRange {
  const now = new Date();
  const currentDay = now.getDay(); // 0=Sun
  const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset + offset * 7);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const startMonth = TURKISH_MONTHS[monday.getMonth()];
  const endMonth = TURKISH_MONTHS[sunday.getMonth()];
  const label = monday.getMonth() === sunday.getMonth()
    ? `${monday.getDate()} - ${sunday.getDate()} ${startMonth} ${monday.getFullYear()}`
    : `${monday.getDate()} ${startMonth} - ${sunday.getDate()} ${endMonth} ${sunday.getFullYear()}`;

  // dayDates indexed by DAYS_OF_WEEK order: Mon(1),Tue(2),...,Sat(6),Sun(0)
  const dayDates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    dayDates.push(`${d.getDate()} ${TURKISH_SHORT_MONTHS[d.getMonth()]}`);
  }

  return { start: monday, end: sunday, label, dayDates };
}

export const SESSION_TYPE_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  Theoretical: {
    bg: 'bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/25',
    border: 'border-mtu-turquoise-300/60 dark:border-mtu-turquoise-500/40',
    text: 'text-mtu-turquoise-700 dark:text-mtu-turquoise-300',
  },
  Practical: {
    bg: 'bg-mtu-orange-100/80 dark:bg-mtu-orange-500/25',
    border: 'border-mtu-orange-300/60 dark:border-mtu-orange-500/40',
    text: 'text-mtu-orange-700 dark:text-mtu-orange-300',
  },
  Exam: {
    bg: 'bg-red-100/80 dark:bg-red-500/25',
    border: 'border-red-300/60 dark:border-red-500/40',
    text: 'text-red-700 dark:text-red-300',
  },
};

// Course type configurations (MTU colors)
export const courseTypeConfig = {
  Theoretical: {
    label: 'Teorik',
    color: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    bgColor: 'bg-mtu-turquoise-500/10',
    borderColor: 'border-mtu-turquoise-500/30',
  },
  Practical: {
    label: 'Uygulama',
    color: 'text-mtu-orange-600 dark:text-mtu-orange-400',
    bgColor: 'bg-mtu-orange-500/10',
    borderColor: 'border-mtu-orange-500/30',
  },
  Both: {
    label: 'Teorik + Uygulama',
    color: 'text-mtu-navy-600 dark:text-mtu-navy-300',
    bgColor: 'bg-mtu-navy-500/10',
    borderColor: 'border-mtu-navy-500/30',
  },
} as const;

// Filter status configurations (MTU colors)
export const filterStatusConfig = {
  all: {
    label: 'Tümü',
    color: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    activeBg: 'bg-mtu-turquoise-500/15 dark:bg-mtu-turquoise-500/20',
    activeBorder: 'border-mtu-turquoise-400/40 dark:border-mtu-turquoise-500/30',
  },
  active: {
    label: 'Aktif',
    color: 'text-emerald-600 dark:text-emerald-400',
    activeBg: 'bg-emerald-500/15 dark:bg-emerald-500/20',
    activeBorder: 'border-emerald-400/40 dark:border-emerald-500/30',
  },
  risk: {
    label: 'Riskli',
    color: 'text-mtu-orange-600 dark:text-mtu-orange-400',
    activeBg: 'bg-mtu-orange-500/15 dark:bg-mtu-orange-500/20',
    activeBorder: 'border-mtu-orange-400/40 dark:border-mtu-orange-500/30',
  },
} as const;

// Attendance status configurations
export const attendanceStatusConfig = {
  excellent: { label: 'Mükemmel', variant: 'success' as const, threshold: 80 },
  good: { label: 'İyi', variant: 'info' as const, threshold: 60 },
  warning: { label: 'Dikkat', variant: 'warning' as const, threshold: 40 },
  critical: { label: 'Kritik', variant: 'error' as const, threshold: 0 },
} as const;

export type AttendanceStatusKey = keyof typeof attendanceStatusConfig;
