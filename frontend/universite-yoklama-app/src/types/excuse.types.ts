// ═══════════════════════════════════════════════════════════════════════════════
// EXCUSE TYPES - Mazeret Tipleri
// Backend: ExcuseDTOs.cs karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Mazeret durumu
 */
export type ExcuseStatus = 'Pending' | 'Approved' | 'Rejected';

// ─────────────────────────────────────────────────────────────────────────────
// EXCUSE REQUESTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Mazeret oluşturma
 * Backend: CreateExcuseDto
 */
export interface ExcuseFile {
  id: number;
  contentType: string;
  originalFileName: string;
  fileSize: number;
  uploadedAt: string;
}

export interface CreateExcuseDto {
  attendanceRecordId: number;
  reason: string;
  fileIds?: number[];
}

/**
 * Mazeret değerlendirme
 * Backend: ReviewExcuseDto
 */
export interface ReviewExcuseDto {
  isApproved: boolean;
  adminResponse?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// EXCUSE RESPONSES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Mazeret bilgisi
 * Backend: ExcuseDto
 */
export interface Excuse {
  id: number;
  studentId: number;
  studentName?: string;
  studentNumber?: string;
  attendanceRecordId: number;

  // Yoklama oturum bilgileri
  sessionId: number;
  courseName?: string;
  courseCode?: string;
  teacherName?: string;
  sessionType?: string;

  // Sınav bilgileri
  isExam: boolean;
  examType?: string;
  examTypeName?: string;

  sessionDate: string;
  sessionStartTime: string;
  sessionEndTime: string;
  classroomName?: string;
  buildingName?: string;

  // Yoklama durumu
  isPresent: boolean;
  isLocationValid: boolean;
  distanceFromClassroom?: number;
  attendanceStatus?: string;
  attendanceFailureReason?: string;

  // Mazeret bilgileri
  reason?: string;
  files: ExcuseFile[];
  status?: ExcuseStatus;
  submittedAt: string;

  // Değerlendirme bilgileri
  reviewedBy?: number;
  reviewerName?: string;
  reviewedAt?: string;
  adminResponse?: string;
  isExcused: boolean;

  // Süre bilgisi
  excuseDeadline?: string;
  isExpired: boolean;
}

/**
 * Mazeret bildirilebilir yoklama kaydı
 * Backend: ExcusableAttendanceDto
 */
export interface ExcusableAttendance {
  attendanceRecordId: number;
  sessionId: number;

  // Ders bilgileri
  courseName?: string;
  courseCode?: string;
  teacherName?: string;
  sessionType?: string;

  // Sınav bilgileri
  isExam: boolean;
  examType?: string;
  examTypeName?: string;

  // Oturum bilgileri
  sessionDate: string;
  sessionStartTime: string;
  sessionEndTime: string;
  classroomName?: string;
  buildingName?: string;

  // Yoklama durumu
  isPresent: boolean;
  isLocationValid: boolean;
  isExcused: boolean;
  distanceFromClassroom?: number;
  attendanceFailureReason?: string;

  // Mazeret durumu
  hasExcuse: boolean;
  excuseId?: number;
  excuseStatus?: ExcuseStatus;

  // Süre bilgisi
  excuseDeadline: string;
  remainingDays: number;
  isExpired: boolean;
}

/**
 * Mazeret özeti
 * Backend: ExcuseSummaryDto
 */
export interface ExcuseSummary {
  totalCount: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// EXCUSE FILTERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Mazeret filtresi
 */
export interface ExcuseFilter {
  status?: ExcuseStatus;
  courseId?: number;
  studentId?: number;
  startDate?: string;
  endDate?: string;
}

/**
 * Toplu mazeret işlemi
 */
export interface BulkExcuseDto {
  excuseIds: number[];
  rejectionReason?: string;
}
