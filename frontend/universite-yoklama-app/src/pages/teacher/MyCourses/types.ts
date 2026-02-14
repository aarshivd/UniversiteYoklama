// Teacher MyCourses Types

import type { Course, SessionTemplate, CourseType } from '@/types/course.types';
export type { TeacherCourseStatus } from '@/types/attendance.types';

export type FilterStatus = 'all' | 'active' | 'risk';
export type SortBy = 'name' | 'code' | 'students' | 'attendance';
export type ViewMode = 'table' | 'list';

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

// Course type configurations
export const courseTypeConfig = {
  Theoretical: {
    label: 'Teorik',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
  },
  Practical: {
    label: 'Uygulama',
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/30',
  },
  Both: {
    label: 'Teorik + Uygulama',
    color: 'text-mtu-turquoise-400',
    bgColor: 'bg-mtu-turquoise-500/10',
    borderColor: 'border-mtu-turquoise-500/30',
  },
} as const;

// Filter status configurations
export const filterStatusConfig = {
  all: {
    label: 'Tümü',
    color: 'text-mtu-gray-300',
  },
  active: {
    label: 'Aktif',
    color: 'text-emerald-400',
  },
  risk: {
    label: 'Riskli',
    color: 'text-red-400',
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
