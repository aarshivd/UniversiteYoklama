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
  sessionType: 'Theoretical' | 'Practical' | 'Midterm' | 'Final' | 'Makeup';
  examSessionId?: number;
  examType?: string;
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
  sessionType: 'all' | 'Theoretical' | 'Practical' | 'Midterm' | 'Final' | 'Makeup';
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
    color: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    bgColor: 'bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/15',
    borderColor: 'border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/30',
  },
  Completed: {
    label: 'Tamamlandı',
    color: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    bgColor: 'bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/15',
    borderColor: 'border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/30',
  },
  Cancelled: {
    label: 'İptal Edildi',
    color: 'text-mtu-orange-600 dark:text-mtu-orange-400',
    bgColor: 'bg-mtu-orange-50/60 dark:bg-mtu-orange-500/15',
    borderColor: 'border-mtu-orange-200/50 dark:border-mtu-orange-500/30',
  },
};

// Session type config
export const sessionTypeConfig = {
  Theoretical: {
    label: 'Teorik',
    color: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    bgColor: 'bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/15',
  },
  Practical: {
    label: 'Uygulama',
    color: 'text-mtu-orange-600 dark:text-mtu-orange-400',
    bgColor: 'bg-mtu-orange-50/60 dark:bg-mtu-orange-500/15',
  },
  Midterm: {
    label: 'Vize Sınavı',
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-50/60 dark:bg-red-500/15',
  },
  Final: {
    label: 'Final Sınavı',
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-50/60 dark:bg-red-500/15',
  },
  Makeup: {
    label: 'Bütünleme Sınavı',
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-50/60 dark:bg-red-500/15',
  },
};

// Attendance rate color helper
export const getAttendanceColor = (rate: number) => ({
  text: rate >= 70 ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
      : rate >= 50 ? 'text-mtu-gold-600 dark:text-mtu-gold-400'
      : 'text-mtu-orange-600 dark:text-mtu-orange-400',
  bg: rate >= 70 ? 'bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/10'
    : rate >= 50 ? 'bg-mtu-gold-50/60 dark:bg-mtu-gold-500/10'
    : 'bg-mtu-orange-50/60 dark:bg-mtu-orange-500/10',
  border: rate >= 70 ? 'border-l-mtu-turquoise-400'
        : rate >= 50 ? 'border-l-mtu-gold-400'
        : 'border-l-mtu-orange-400',
});

// Attendance status config for individual student records
export const attendanceStatusConfig: Record<AttendanceStatus, {
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
}> = {
  Present: {
    label: 'Mevcut',
    color: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    bgColor: 'bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/15',
    borderColor: 'border-l-mtu-turquoise-400',
  },
  Absent: {
    label: 'Yok',
    color: 'text-mtu-orange-600 dark:text-mtu-orange-400',
    bgColor: 'bg-mtu-orange-50/60 dark:bg-mtu-orange-500/15',
    borderColor: 'border-l-mtu-orange-400',
  },
  Late: {
    label: 'Geç',
    color: 'text-mtu-gold-600 dark:text-mtu-gold-400',
    bgColor: 'bg-mtu-gold-50/60 dark:bg-mtu-gold-500/15',
    borderColor: 'border-l-mtu-gold-400',
  },
  Excused: {
    label: 'İzinli',
    color: 'text-mtu-navy-600 dark:text-mtu-navy-300',
    bgColor: 'bg-mtu-navy-50/60 dark:bg-mtu-navy-500/15',
    borderColor: 'border-l-mtu-navy-400',
  },
};
