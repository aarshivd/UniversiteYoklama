// Student Dashboard Types
// Based on backend API response DTOs

import type {
  StudentRecentAttendance,
  StudentPerformance,
  StudentRiskCourse,
} from '@/types/dashboard.types';

/**
 * Student statistics data
 */
export interface StudentStatistics {
  readonly totalCourses: number;
  readonly attendanceRate: number;
  readonly attendedSessions: number;
  readonly missedSessions: number;
  readonly totalSessions: number;
  readonly coursesAtRisk: number;
  readonly todayScheduleCount: number;
}

/**
 * Today's schedule item
 */
export interface TodayScheduleItem {
  readonly courseId: number;
  readonly courseName: string;
  readonly courseCode: string;
  readonly classroomName: string;
  readonly buildingName: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly sessionType: string;
  readonly teacherName?: string;
  readonly hasActiveSession: boolean;
  readonly activeSessionId?: number;
  readonly alreadyAttended?: boolean;
  readonly status: string;
}

/**
 * Active attendance session
 */
export interface ActiveSession {
  readonly sessionId: number;
  readonly courseId: number;
  readonly courseCode: string;
  readonly courseName: string;
  readonly teacherName: string;
  readonly classroomName: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly remainingTime: number;
  readonly qrCodeExpiry: number;
}

/**
 * Complete student dashboard data
 */
export interface StudentDashboardData {
  readonly statistics: StudentStatistics;
  readonly todaySchedule: readonly TodayScheduleItem[];
  readonly recentAttendances: readonly StudentRecentAttendance[];
  readonly performance: StudentPerformance | null;
  readonly riskCourses: readonly StudentRiskCourse[];
}
