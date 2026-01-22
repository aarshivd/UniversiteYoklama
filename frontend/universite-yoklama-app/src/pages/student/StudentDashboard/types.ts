// Student Dashboard Types
// Based on backend API response DTOs

/**
 * Student statistics data
 */
export interface StudentStatistics {
  readonly totalCourses: number;
  readonly attendanceRate: number;
  readonly totalAttendance: number;
  readonly upcomingClasses: number;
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
}

/**
 * Recent attendance record
 */
export interface RecentAttendanceItem {
  readonly courseId: number;
  readonly courseName: string;
  readonly sessionDate: string;
  readonly status: 'Present' | 'Absent' | 'Late' | 'Excused';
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
 * Risk course alert data
 */
export interface RiskCourse {
  readonly courseId: number;
  readonly courseCode: string;
  readonly courseName: string;
  readonly riskLevel: 'Warning' | 'Critical';
  readonly riskType: 'Theoretical' | 'Practical';
  readonly currentAbsences: number;
  readonly absenceLimit: number;
  readonly remainingAbsences: number;
}

/**
 * Complete student dashboard data
 */
export interface StudentDashboardData {
  readonly statistics: StudentStatistics;
  readonly todaySchedule: readonly TodayScheduleItem[];
  readonly recentAttendance: readonly RecentAttendanceItem[];
}
