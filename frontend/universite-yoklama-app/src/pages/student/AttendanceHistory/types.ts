
export type AttendanceStatus = 'Present' | 'Absent' | 'Excused';

export interface AttendanceHistoryFilter {
  startDate?: string;
  endDate?: string;
  courseCode?: string;
  status?: AttendanceStatus | 'all';
}

export interface AttendanceStatsSummary {
  totalSessions: number;
  presentCount: number;
  absentCount: number;
  excusedCount: number;
  attendanceRate: number;
}

export interface MappedAttendanceRecord {
  id: number;
  sessionId: number;
  courseCode: string;
  courseName: string;
  sessionDate: string;
  sessionType: string;
  status: AttendanceStatus;
  timestamp?: string;
  distanceFromClassroom?: number;
  isLocationValid: boolean;

  ipAddress?: string | null;
  userAgent?: string | null;
}

