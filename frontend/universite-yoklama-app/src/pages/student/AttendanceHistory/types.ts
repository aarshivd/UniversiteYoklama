// AttendanceHistory Page Types

// Attendance status type
export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

// Filter - courseCode kullan (courseId değil - backend courseId sağlamıyor!)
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
  lateCount: number;
  excusedCount: number;
  attendanceRate: number;
}

// Mapped attendance record with local status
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
}
