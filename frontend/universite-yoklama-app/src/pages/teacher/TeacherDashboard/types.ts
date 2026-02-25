// Teacher Dashboard Types
// Based on backend API response DTOs

import type {
  TodayTeacherSchedule,
  RecentSession,
  TeacherPerformance,
  TeacherUpcomingCourse,
} from '@/types/dashboard.types';

export interface TeacherStatistics {
  readonly totalCourses: number;
  readonly totalStudents: number;
  readonly activeSessionsCount: number;
  readonly averageAttendanceRate: number;
  readonly todaySessions: number;
  readonly totalSessionsThisMonth: number;
  readonly lowAttendanceCourses: number;
}

export interface TodayScheduleItem extends TodayTeacherSchedule {
  // Extended from base type - already readonly
}

export interface ActiveSessionItem {
  readonly sessionId: number;
  readonly courseId: number;
  readonly courseCode: string;
  readonly courseName: string;
  readonly classroomName: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly sessionType: string;
  readonly attendedCount: number;
  readonly totalStudents: number;
  readonly remainingTime: number;
  readonly attendanceRate: number;
}

export interface RiskStudent {
  readonly studentId: number;
  readonly studentNumber: string;
  readonly studentName: string;
  readonly courseId: number;
  readonly courseCode: string;
  readonly courseName: string;
  readonly currentAbsences: number;
  readonly absenceLimit: number;
  readonly remainingAbsences: number;
  readonly riskLevel: 'Warning' | 'Critical';
  readonly attendanceRate: number;
}

export interface CoursePerformanceItem {
  readonly courseId: number;
  readonly courseCode: string;
  readonly courseName: string;
  readonly studentCount: number;
  readonly totalSessions: number;
  readonly averageAttendance: number;
  readonly riskStudentsCount: number;
  readonly classroomName?: string;
  readonly buildingName?: string;
}

export interface PendingExcuseItem {
  readonly excuseId: number;
  readonly studentId: number;
  readonly studentNumber: string;
  readonly studentName: string;
  readonly courseId: number;
  readonly courseCode: string;
  readonly courseName: string;
  readonly sessionDate: string;
  readonly reason: string;
  readonly submittedAt: string;
  readonly hasDocument: boolean;
}

export interface TeacherDashboardData {
  readonly statistics: TeacherStatistics;
  readonly todaySchedule: readonly TodayScheduleItem[];
  readonly activeSessions: readonly ActiveSessionItem[];
  readonly riskStudents: readonly RiskStudent[];
  readonly coursePerformance: readonly CoursePerformanceItem[];
  readonly pendingExcuses: readonly PendingExcuseItem[];
  readonly recentSessions: readonly RecentSession[];
  readonly performance: TeacherPerformance | null;
  readonly upcomingCourses: readonly TeacherUpcomingCourse[];
}

// Status configurations — dual-mode (light + dark)
export const sessionStatusConfig = {
  Active: {
    label: 'Aktif',
    color: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    bgColor: 'bg-mtu-turquoise-100/50 dark:bg-mtu-turquoise-500/10',
    borderColor: 'border-mtu-turquoise-300/50 dark:border-mtu-turquoise-500/30',
    dotPulse: true,
  },
  InProgress: {
    label: 'Devam Ediyor',
    color: 'text-mtu-gold-600 dark:text-mtu-gold-400',
    bgColor: 'bg-mtu-gold-100/50 dark:bg-mtu-gold-500/10',
    borderColor: 'border-mtu-gold-300/50 dark:border-mtu-gold-500/30',
    dotPulse: true,
  },
  Upcoming: {
    label: 'Yaklaşan',
    color: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    bgColor: 'bg-mtu-turquoise-100/50 dark:bg-mtu-turquoise-500/10',
    borderColor: 'border-mtu-turquoise-300/50 dark:border-mtu-turquoise-500/30',
    dotPulse: false,
  },
  Completed: {
    label: 'Tamamlandı',
    color: 'text-mtu-gray-500 dark:text-mtu-gray-400',
    bgColor: 'bg-mtu-gray-100/50 dark:bg-mtu-gray-500/10',
    borderColor: 'border-mtu-gray-200/50 dark:border-mtu-gray-500/30',
    dotPulse: false,
  },
} as const;

export const riskLevelConfig = {
  Warning: {
    label: 'Uyarı',
    color: 'text-mtu-gold-700 dark:text-mtu-gold-400',
    bgColor: 'bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10',
    borderColor: 'border-mtu-gold-200/50 dark:border-mtu-gold-500/30',
  },
  Critical: {
    label: 'Kritik',
    color: 'text-mtu-orange-700 dark:text-mtu-orange-400',
    bgColor: 'bg-mtu-orange-50/80 dark:bg-mtu-orange-500/10',
    borderColor: 'border-mtu-orange-200/50 dark:border-mtu-orange-500/30',
  },
} as const;
