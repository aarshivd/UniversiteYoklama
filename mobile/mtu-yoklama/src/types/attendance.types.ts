export interface AttendanceSession {
  id: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  sessionCode: string;
  qrCodeData: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
  classroomName?: string;
  classroomLatitude?: number;
  classroomLongitude?: number;
  classroomTolerance?: number;
}

export interface StartAttendanceRequest {
  sessionTemplateId: number;
  durationMinutes: number;
}

export interface UpcomingSession {
  sessionTemplateId: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  sessionType: string;
  canStart: boolean;
  minutesUntilStart: number;
  hasActiveSession: boolean;
  activeSessionId?: number;
}

export interface SubmitAttendanceDto {
  qrCodeData: string;
  locationLatitude: number;
  locationLongitude: number;
}

export interface AttendanceResponse {
  success: boolean;
  message: string;
  sessionId?: number;
  isLocationValid?: boolean;
  distanceFromClassroom?: number;
  attendanceTime?: string;
}

export interface RefreshQrResult {
  success: boolean;
  newQrCodeData: string;
  newSessionCode: string;
  expiresAt: string;
}

export interface LiveSessionDto {
  sessionId: number;
  courseName: string;
  sessionCode: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  attendedStudents: LiveSessionStudent[];
  notAttendedStudents: LiveSessionStudent[];
}

export interface LiveSessionStudent {
  studentId: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  attendanceTime?: string;
  isPresent: boolean;
  distanceFromClassroom?: number;
  isLocationValid?: boolean;
  ipAddress?: string | null;
  userAgent?: string | null;
  deviceHash?: string | null;
}

export interface AttendanceRecord {
  id: number;
  sessionId: number;
  studentId: number;
  timestamp: string;
  isPresent: boolean;
  latitude?: number;
  longitude?: number;
  distanceFromClassroom?: number;
  isLocationValid: boolean;
  isExcused: boolean;
  ipAddress?: string | null;
  userAgent?: string | null;
  deviceHash?: string | null;
}

export interface FinalizeAttendanceRequest {
  verifiedStudentIds: number[];
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Excused' | 'Late';
