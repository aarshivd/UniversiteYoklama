
export type { AttendanceStatus } from '@/utils/constants';



export interface AttendanceSession {
  id: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomId?: number;
  classroomName: string;
  buildingName: string;
  teacherId: number;
  teacherName: string;
  sessionCode: string;
  qrCodeData?: string;
  qrCodeExpiry?: string;
  startTime: string;
  endTime: string;
  validityDuration: number;
  codeValidityDuration: number;
  isActive: boolean;
  attendeeCount: number;
  enrolledStudentsCount: number;
  attendedStudentsCount: number;
  attendanceRate: number;
  canStartAttendance: boolean;
  sessionType: string;
  createdDate: string;
  blockGroupId?: string;
  blockOwnerSessionId?: number;
  blockSize?: number;
}


export interface SessionInfo {
  sessionId: number;
  courseName: string;
  classroomName: string;
  startTime: string;
  endTime: string;
}



export interface StartAttendanceDto {
  courseId: number;
  classroomId: number;
  validityDurationMinutes: number;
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
  classroomName?: string;
  buildingName?: string;
  sessionType: 'Theoretical' | 'Practical';
  startTime: string;
  endTime: string;
  durationMinutes: number;
  tolerance: number;
  canStart: boolean;
  minutesUntilStart: number;
  hasActiveSession: boolean;
  activeSessionId?: number;
  isFinalized?: boolean;
  blockGroupId?: string;
  isBlockMember?: boolean;
  isBlockOwner?: boolean;
  blockSize?: number;
}

export interface BlockTimeRange {
  startTime: string;
  endTime: string;
}

export interface BlockMember {
  sessionId: number;
  sessionTemplateId?: number;
  startTime: string;
  endTime: string;
  isOwner: boolean;
  sessionType: 'Theoretical' | 'Practical';
  isFinalized: boolean;
}

export interface BlockAttendanceSession extends AttendanceSession {
  blockGroupId?: string;
  blockOwnerSessionId?: number;
  blockSize?: number;
  members: BlockMember[];
}

export interface StartBlockRequest {
  sessionTemplateIds: number[];
  durationMinutes: number;
}


export interface RefreshQrResult {
  success: boolean;
  errorMessage?: string;
  newQrCodeData?: string;
  newSessionCode?: string;
  expiresAt?: string;

  cooldownSkipped?: boolean;
}


export interface SetAutoRefreshRequest {
  enabled: boolean;
}


export interface SubmitAttendanceDto {
  qrCodeData: string;
  locationLatitude: number;
  locationLongitude: number;
  locationMocked?: boolean;
  locationAccuracy?: number;
}


export interface MarkAttendanceDto {
  sessionId: number;
  studentId: number;
  latitude?: number;
  longitude?: number;
}


export interface AttendanceSubmitWithCodeDto {
  sessionId: number;
  sessionCode: string;
  latitude?: number;
  longitude?: number;
}


export interface FinalizeSessionDto {
  sessionId: number;
  teacherId: number;
}



export interface AttendanceResponse {
  success: boolean;
  message: string;
  sessionId: number;
  isLocationValid: boolean;
  distanceFromClassroom?: number;
  attendanceTime?: string;
  failureReason?: string;
  timestamp: string;
  sessionInfo: SessionInfo;
}


export interface QrCodeData {
  sessionId: number;
  courseId: number;
  sessionCode: string;
  timestamp: string;
  token: string;
}



export interface AttendanceRecord {
  id: number;
  sessionId: number;
  studentId: number;
  studentNumber: string;
  studentName: string;
  timestamp: string;
  isPresent: boolean;
  locationLatitude?: number;
  locationLongitude?: number;
  distanceFromClassroom?: number;
  isLocationValid: boolean;
  isExcused: boolean;
  courseName?: string;
  sessionCode?: string;
  sessionDate?: string;
  excuseReason?: string;
  attendanceStatus: string;
  statusCode?: number;
  statusText?: string;
  attemptCount: number;
  lastFailureReason?: string;
  blockGroupId?: string;
  blockSize?: number;
  blockTimeRanges?: BlockTimeRange[];
  ipAddress?: string | null;
  userAgent?: string | null;
  deviceHash?: string | null;
  profilePhotoUpdatedAt?: string | null;
}


export interface StudentAttendance {
  id: number;
  sessionId: number;
  courseName: string;
  courseCode: string;
  sessionDate: string;
  sessionType: string;
  classroomName: string;
  buildingName: string;
  isPresent: boolean;
  isLocationValid: boolean;
  distanceFromClassroom?: number;
  timestamp?: string;
  isExcused: boolean;
  attendanceStatus: string;
  statusCode?: number;
  minutesLate?: number;
  ipAddress?: string | null;
  userAgent?: string | null;
  deviceHash?: string | null;
}


export interface AttendanceReport {
  courseId: number;
  courseName: string;
  totalSessions: number;
  attendedSessions: number;
  attendancePercentage: number;
  records: StudentAttendance[];
}



export interface AttendanceAttempt {
  id: number;
  attemptTime: string;
  locationLatitude?: number;
  locationLongitude?: number;
  distanceFromClassroom?: number;
  isLocationValid: boolean;
  isSuccessful: boolean;
  failureReason?: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  deviceHash?: string | null;
}


export interface FinalizeAttendanceRequest {
  verifiedStudentIds: number[];
}

export interface FinalizeAttendanceResult {
  verifiedCount: number;
  rejectedCount: number;
  absentCount: number;
}



export interface TeacherCourseStatus {
  courseId: number;
  courseName: string;
  courseCode: string;
  hasActiveSession: boolean;
  activeSessionId?: number;
  todaySessionCount: number;
  completedSessionCount: number;
}


export type AttendanceStatusType =
  | 'PresentOnTime'
  | 'Absent'
  | 'Excused';

export interface AdminUpdateAttendanceItem {
  recordId: number;
  newStatus: AttendanceStatusType;
  reason?: string;
}

export interface AdminBulkUpdateAttendanceDto {
  sessionId: number;
  updates: AdminUpdateAttendanceItem[];
}

export interface AdminAttendanceUpdateResultDto {
  updatedCount: number;
  failedCount: number;
  errors: string[];
}

