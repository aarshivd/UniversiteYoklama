// ═══════════════════════════════════════════════════════════════════════════════
// ATTENDANCE TYPES - Yoklama Tipleri
// Backend: AttendanceDTOs.cs karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

// Re-export AttendanceStatus from constants (single source of truth)
export type { AttendanceStatus } from '@/utils/constants';

// ─────────────────────────────────────────────────────────────────────────────
// ATTENDANCE SESSION
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Yoklama oturumu
 * Backend: AttendanceSessionDto
 */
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
}

/**
 * Oturum bilgisi
 * Backend: SessionInfoDto
 */
export interface SessionInfo {
  sessionId: number;
  courseName: string;
  classroomName: string;
  startTime: string;
  endTime: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// ATTENDANCE REQUESTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Yoklama oturumu başlatma
 * Backend: StartAttendanceDto
 */
export interface StartAttendanceDto {
  courseId: number;
  classroomId: number;
  validityDurationMinutes: number; // 5-120 dakika
}

/**
 * QR kod ile yoklama verme
 * Backend: SubmitAttendanceDto
 */
export interface SubmitAttendanceDto {
  qrCodeData: string;
  locationLatitude: number;
  locationLongitude: number;
}

/**
 * Yoklama işaretleme
 * Backend: MarkAttendanceDto
 */
export interface MarkAttendanceDto {
  sessionId: number;
  studentId: number;
  latitude?: number;
  longitude?: number;
}

/**
 * Oturum kodu ile yoklama verme
 * Backend: AttendanceSubmitDto
 */
export interface AttendanceSubmitWithCodeDto {
  sessionId: number;
  sessionCode: string;
  latitude?: number;
  longitude?: number;
}

/**
 * Oturumu sonlandırma
 * Backend: FinalizeSessionDto
 */
export interface FinalizeSessionDto {
  sessionId: number;
  teacherId: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// ATTENDANCE RESPONSES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Yoklama yanıtı
 * Backend: AttendanceResponseDto
 */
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

/**
 * QR kod verisi
 * Backend: QrCodeDataDto
 */
export interface QrCodeData {
  sessionId: number;
  courseId: number;
  sessionCode: string;
  timestamp: string;
  token: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// ATTENDANCE RECORD
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Yoklama kaydı
 * Backend: AttendanceRecordDto
 */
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
}

/**
 * Öğrenci yoklama kaydı
 * Backend: StudentAttendanceDto
 */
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
}

/**
 * Yoklama raporu
 * Backend: AttendanceReportDto
 */
export interface AttendanceReport {
  courseId: number;
  courseName: string;
  totalSessions: number;
  attendedSessions: number;
  attendancePercentage: number;
  records: StudentAttendance[];
}

// ─────────────────────────────────────────────────────────────────────────────
// ATTENDANCE ATTEMPT
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Yoklama denemesi
 * Backend: AttendanceAttemptDto
 */
export interface AttendanceAttempt {
  id: number;
  attemptTime: string;
  locationLatitude?: number;
  locationLongitude?: number;
  distanceFromClassroom?: number;
  isLocationValid: boolean;
  isSuccessful: boolean;
  failureReason?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// TEACHER COURSE STATUS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Öğretmen ders durumu
 */
export interface TeacherCourseStatus {
  courseId: number;
  courseName: string;
  courseCode: string;
  hasActiveSession: boolean;
  activeSessionId?: number;
  todaySessionCount: number;
  completedSessionCount: number;
}
