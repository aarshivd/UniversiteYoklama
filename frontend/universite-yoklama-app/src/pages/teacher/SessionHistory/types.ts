// SessionHistory Page Types
import type { AttendanceSession, AttendanceRecord, AttendanceStatus } from '@/types/attendance.types';
import type { Course } from '@/types/course.types';

// Re-export for convenience
export type { AttendanceSession, AttendanceRecord, AttendanceStatus, Course };

// Session summary for list
export interface SessionSummary {
  id: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomName: string;
  sessionType: 'Theoretical' | 'Practical';
  startTime: string;
  endTime: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  attendanceRate: number;
  status: SessionStatus;
}

// Session status
export type SessionStatus = 'Active' | 'Completed' | 'Cancelled';

// Filter types
export interface SessionFilters {
  courseId: number | null;
  startDate: string | null;
  endDate: string | null;
  sessionType: 'all' | 'Theoretical' | 'Practical';
  status: 'all' | SessionStatus;
}

// Default filters
export const defaultFilters: SessionFilters = {
  courseId: null,
  startDate: null,
  endDate: null,
  sessionType: 'all',
  status: 'all',
};

// Stats summary
export interface SessionStatsSummary {
  totalSessions: number;
  completedSessions: number;
  averageAttendanceRate: number;
  totalStudentsAttended: number;
}

// Session detail with records
export interface SessionDetail extends SessionSummary {
  records: SessionRecord[];
}

// Individual attendance record
export interface SessionRecord {
  studentId: number;
  studentNumber: string;
  fullName: string;
  status: AttendanceStatus;
  attendanceTime?: string;
  deviceInfo?: string;
}

// Status config
export interface SessionStatusConfig {
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

export const sessionStatusConfig: Record<SessionStatus, SessionStatusConfig> = {
  Active: {
    label: 'Aktif',
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/20',
    borderColor: 'border-emerald-500/30',
  },
  Completed: {
    label: 'Tamamlandı',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20',
    borderColor: 'border-blue-500/30',
  },
  Cancelled: {
    label: 'İptal Edildi',
    color: 'text-red-400',
    bgColor: 'bg-red-500/20',
    borderColor: 'border-red-500/30',
  },
};

// Session type config
export const sessionTypeConfig = {
  Theoretical: {
    label: 'Teorik',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20',
  },
  Practical: {
    label: 'Uygulama',
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/20',
  },
};
