import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

export interface StudentStatistics {
  totalCourses: number;
  totalSessions: number;
  attendedSessions: number;
  missedSessions: number;
  overallAttendanceRate: number;
  coursesAtRisk: number;
  todayScheduleCount: number;
}

export interface StudentCourseStatus {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  teacherName: string;
  totalSessions: number;
  attendedSessions: number;
  missedSessions: number;
  attendanceRate: number;
  status: 'Excellent' | 'Good' | 'Warning' | 'Critical';
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  theoreticalAbsences: number;
  practicalAbsences: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface TodayStudentSchedule {
  courseId: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  startTime: string;
  endTime: string;
  classroomName: string;
  buildingName: string;
  sessionType: string;
  hasActiveSession: boolean;
  activeSessionId?: number;
  alreadyAttended: boolean;
  status: string;
  blockGroupId?: string;
  blockSize?: number;
  blockTimeRanges?: { startTime: string; endTime: string }[];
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

export interface RecentAttendance {
  sessionId: number;
  courseCode: string;
  courseName: string;
  sessionDate: string;
  checkinTime?: string;
  isPresent: boolean;
  isValidLocation?: boolean;
  distanceFromClassroom?: number;
  status: string;
}

export interface StudentPerformance {
  bestCourseRate: number;
  bestCourseName: string;
  worstCourseRate: number;
  worstCourseName: string;
  consecutiveAttendance: number;
  thisWeekAttendance: number;
  thisWeekTotal: number;
}

export interface StudentRisk {
  courseId: number;
  courseCode: string;
  courseName: string;
  riskLevel: 'Critical' | 'Warning' | 'Exceeded';
  riskType: string;
  currentAbsences: number;
  absenceLimit: number;
  remainingAbsences: number;
  isFailedByAbsence?: boolean;
  failedByAbsenceAt?: string | null;
}

export interface StudentDashboard {
  statistics: StudentStatistics;
  courses: StudentCourseStatus[];
  todaySchedule: TodayStudentSchedule[];
  recentAttendances: RecentAttendance[];
  performance: StudentPerformance;
  riskCourses: StudentRisk[];
}

export const dashboardApi = {
  async getStudentDashboard(studentId: number, semesterId?: number | null): Promise<StudentDashboard> {
    const params = new URLSearchParams();
    if (semesterId) params.append('semesterId', semesterId.toString());
    const query = params.toString();
    const url = query ? `/dashboard/student/${studentId}?${query}` : `/dashboard/student/${studentId}`;
    const { data } = await apiClient.get<ApiResponse<StudentDashboard>>(url);
    return data.data!;
  },
};

export default dashboardApi;
