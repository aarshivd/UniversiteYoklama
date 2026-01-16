// Student Dashboard Types
// Based on backend API response DTOs

export interface StudentStatistics {
  totalCourses: number;
  attendanceRate: number;
  totalAttendance: number;
  upcomingClasses: number;
}

export interface TodayScheduleItem {
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomName: string;
  buildingName: string;
  startTime: string;
  endTime: string;
  sessionType: string;
  teacherName?: string;
  hasActiveSession: boolean;
  activeSessionId?: number;
  alreadyAttended?: boolean;
}

export interface RecentAttendanceItem {
  courseId: number;
  courseName: string;
  sessionDate: string;
  status: 'Present' | 'Absent' | 'Late' | 'Excused';
}

export interface ActiveSession {
  sessionId: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  classroomName: string;
  startTime: string;
  endTime: string;
  remainingTime: number;
  qrCodeExpiry: number;
}

export interface RiskCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  riskLevel: 'Warning' | 'Critical';
  riskType: 'Theoretical' | 'Practical';
  currentAbsences: number;
  absenceLimit: number;
  remainingAbsences: number;
}

export interface StudentDashboardData {
  statistics: StudentStatistics;
  todaySchedule: TodayScheduleItem[];
  recentAttendance: RecentAttendanceItem[];
}
