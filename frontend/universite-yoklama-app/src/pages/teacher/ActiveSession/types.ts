import type { AttendanceSession, AttendanceRecord, AttendanceStatus, BlockMember } from '@/types/attendance.types';

export type { AttendanceSession, AttendanceRecord, AttendanceStatus, BlockMember };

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

  autoRefreshEnabled: boolean;
  presentCount: number;
  absentCount: number;
  attendedStudents: AttendedStudent[];
  notAttendedStudents: NotAttendedStudent[];
  blockGroupId?: string;
  blockOwnerSessionId?: number;
  blockSize?: number;
  blockMembers?: BlockMember[];
}

export type AttendanceMarkSource = 'Qr' | 'Manual' | 'Excuse' | 'AdminOverride';

export interface AttendedStudent {
  studentId: number;
  studentNumber: string;
  fullName: string;
  attendanceTime: string;
  status: AttendanceStatus;
  deviceInfo?: string;
  distanceFromClassroom?: number;
  isLocationValid?: boolean;
  markSource?: AttendanceMarkSource;
  markedByName?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  deviceHash?: string | null;
  profilePhotoUpdatedAt?: string | null;
}

export interface NotAttendedStudent {
  studentId: number;
  studentNumber: string;
  fullName: string;
  profilePhotoUpdatedAt?: string | null;
}

export interface SessionStats {
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  attendanceRate: number;
  remainingTime: number;
  isExpired: boolean;
}

export interface QrRefreshResponse {
  qrCodeData: string;
  qrCodeExpiry: string;
}

export type AttendanceTab = 'class' | 'present' | 'absent';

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



export interface QRCodeDisplayProps {
  qrCodeData: string;
  sessionCode: string;
  expiryTime: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onFullScreen: () => void;

  autoRefreshEnabled: boolean;

  onToggleAutoRefresh: () => void;

  lastRefreshAt: number;
}


export interface SessionTimerProps {
  expiryTime: string;
  validityDuration: number;
}


export interface LiveAttendanceListProps {
  attendedStudents: AttendedStudent[];
  notAttendedStudents: NotAttendedStudent[];
  newAttendeeIds: number[];
  onClearNewAttendees: () => void;
  verifiedIds: Set<number>;
  onToggleStudent: (studentId: number) => void;
  onToggleAll: () => void;
  onFinalize: () => void;
  isEnding: boolean;
}


export interface AttendanceProgressProps {
  stats: SessionStats;
}


export interface SessionControlsProps {
  sessionCode: string;
  qrCodeData: string;
  courseName: string;
  courseCode: string;
  expiryTime: string;
  isRefreshing: boolean;
  onRefreshQR: () => void;
}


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

  autoRefreshEnabled: boolean;

  lastRefreshAt: number;
}


