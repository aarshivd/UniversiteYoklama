// Teacher Dashboard Types
// Based on backend API response DTOs

import type { TodayTeacherSchedule } from '@/types/dashboard.types';

export interface TeacherStatistics {
  totalCourses: number;
  totalStudents: number;
  activeSessions: number;
  weeklyAttendanceRate: number;
  monthlyAttendanceRate: number;
  pendingExcuses: number;
  todaySessionsCount: number;
}

export interface TodayScheduleItem extends TodayTeacherSchedule {
  // Extended from base type
}

export interface ActiveSessionItem {
  sessionId: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  classroomName: string;
  startTime: string;
  endTime: string;
  sessionType: string;
  attendedCount: number;
  totalStudents: number;
  remainingTime: number;
  attendanceRate: number;
}

export interface RiskStudent {
  studentId: number;
  studentNumber: string;
  studentName: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  currentAbsences: number;
  absenceLimit: number;
  remainingAbsences: number;
  riskLevel: 'Warning' | 'Critical';
  attendanceRate: number;
}

export interface CoursePerformanceItem {
  courseId: number;
  courseCode: string;
  courseName: string;
  studentCount: number;
  totalSessions: number;
  averageAttendance: number;
  riskStudentsCount: number;
}

export interface PendingExcuseItem {
  excuseId: number;
  studentId: number;
  studentNumber: string;
  studentName: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  sessionDate: string;
  reason: string;
  submittedAt: string;
  hasDocument: boolean;
}

export interface TeacherDashboardData {
  statistics: TeacherStatistics;
  todaySchedule: TodayScheduleItem[];
  activeSessions: ActiveSessionItem[];
  riskStudents: RiskStudent[];
  coursePerformance: CoursePerformanceItem[];
  pendingExcuses: PendingExcuseItem[];
}

// Status configurations
export const sessionStatusConfig = {
  Active: {
    label: 'Aktif',
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/30',
    dotPulse: true,
  },
  InProgress: {
    label: 'Devam Ediyor',
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
    dotPulse: true,
  },
  Upcoming: {
    label: 'Yaklaşan',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
    dotPulse: false,
  },
  Completed: {
    label: 'Tamamlandı',
    color: 'text-mtu-gray-400',
    bgColor: 'bg-mtu-gray-500/10',
    borderColor: 'border-mtu-gray-500/30',
    dotPulse: false,
  },
} as const;

export const riskLevelConfig = {
  Warning: {
    label: 'Uyarı',
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
  },
  Critical: {
    label: 'Kritik',
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/30',
  },
} as const;
