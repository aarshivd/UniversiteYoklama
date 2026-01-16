// AttendanceHistory Page Types

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export interface AttendanceHistoryItem {
  id: number;
  sessionId: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  sessionDate: string;
  sessionType: string;
  status: AttendanceStatus;
  timestamp: string;
  distanceFromClassroom: number | null;
  isLocationValid: boolean;
}

export interface AttendanceHistoryFilter {
  startDate?: string;
  endDate?: string;
  courseId?: number;
  status?: AttendanceStatus | 'all';
}

export interface AttendanceStatsSummary {
  totalSessions: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  attendanceRate: number;
}
