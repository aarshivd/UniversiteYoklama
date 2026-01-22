// ActiveSession Page Types
import type { AttendanceSession, AttendanceRecord, AttendanceStatus } from '@/types/attendance.types';

// Re-export for convenience
export type { AttendanceSession, AttendanceRecord, AttendanceStatus };

// Live session DTO (from API)
export interface LiveSessionDto {
  id: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomId: number;
  classroomName: string;
  sessionType: 'Theoretical' | 'Practical';
  startTime: string;
  endTime?: string;
  isActive: boolean;
  qrCodeData: string;
  sessionCode: string;
  qrCodeExpiry: string;
  validityDurationMinutes: number;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  attendedStudents: AttendedStudent[];
  notAttendedStudents: NotAttendedStudent[];
}

// Student who attended
export interface AttendedStudent {
  studentId: number;
  studentNumber: string;
  fullName: string;
  attendanceTime: string;
  status: AttendanceStatus;
  deviceInfo?: string;
}

// Student who hasn't attended yet
export interface NotAttendedStudent {
  studentId: number;
  studentNumber: string;
  fullName: string;
}

// Session statistics
export interface SessionStats {
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  attendanceRate: number;
  remainingTime: number; // seconds
  isExpired: boolean;
}

// QR refresh response
export interface QrRefreshResponse {
  qrCodeData: string;
  qrCodeExpiry: string;
}

// End session response
export interface EndSessionResponse {
  sessionId: number;
  totalPresent: number;
  totalAbsent: number;
  markedAbsentCount: number;
}

// End session request
export interface EndSessionDto {
  markAbsentForNotAttended: boolean;
}

// Tab type for attendance list
export type AttendanceTab = 'present' | 'absent';

// Session status config
export interface SessionStatusConfig {
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

export const sessionStatusConfig: Record<string, SessionStatusConfig> = {
  active: {
    label: 'Aktif',
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/20',
    borderColor: 'border-emerald-500/30',
  },
  ending: {
    label: 'Bitiyor',
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/20',
    borderColor: 'border-amber-500/30',
  },
  expired: {
    label: 'Süresi Doldu',
    color: 'text-red-400',
    bgColor: 'bg-red-500/20',
    borderColor: 'border-red-500/30',
  },
};

// Attendance status config
export const attendanceStatusConfig: Record<AttendanceStatus, { label: string; color: string }> = {
  Present: {
    label: 'Mevcut',
    color: 'text-emerald-400',
  },
  Absent: {
    label: 'Yok',
    color: 'text-red-400',
  },
  Late: {
    label: 'Geç',
    color: 'text-amber-400',
  },
  Excused: {
    label: 'İzinli',
    color: 'text-blue-400',
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT PROPS INTERFACES
// ═══════════════════════════════════════════════════════════════════════════════

/** QRCodeDisplay component props */
export interface QRCodeDisplayProps {
  qrCodeData: string;
  sessionCode: string;
  expiryTime: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onFullScreen: () => void;
}

/** SessionTimer component props */
export interface SessionTimerProps {
  expiryTime: string;
  validityDuration: number;
}

/** LiveAttendanceList component props */
export interface LiveAttendanceListProps {
  attendedStudents: AttendedStudent[];
  notAttendedStudents: NotAttendedStudent[];
  newAttendeeIds: number[];
  onClearNewAttendees: () => void;
}

/** AttendanceProgress component props */
export interface AttendanceProgressProps {
  stats: SessionStats;
}

/** SessionControls component props */
export interface SessionControlsProps {
  sessionCode: string;
  isRefreshing: boolean;
  isEnding: boolean;
  onRefreshQR: () => void;
  onEndSession: () => void;
}

/** FullScreenQR component props */
export interface FullScreenQRProps {
  isOpen: boolean;
  onClose: () => void;
  qrCodeData: string;
  sessionCode: string;
  courseName: string;
  courseCode: string;
  expiryTime: string;
  presentCount: number;
  totalStudents: number;
  onRefreshQR: () => void;
  isRefreshing: boolean;
}

/** EndSessionModal component props */
export interface EndSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (markAbsent: boolean) => void;
  presentCount: number;
  absentCount: number;
  isEnding: boolean;
}
