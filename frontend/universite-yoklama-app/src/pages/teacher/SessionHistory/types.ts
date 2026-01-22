// SessionHistory Page Types
// Import for local use in this file
import type { AttendanceStatus } from '@/types/attendance.types';

// Re-export for feature consumers
export type { AttendanceStatus } from '@/types/attendance.types';

// Session summary for list
export interface SessionSummary {
  id: string; // Format: "template_{id}_{date}" or "single_{id}"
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
