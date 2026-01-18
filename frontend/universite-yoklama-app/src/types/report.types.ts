// ═══════════════════════════════════════════════════════════════════════════════
// REPORT TYPES - Rapor Tipleri
// Backend: ReportDTOs.cs karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

import type { SessionType } from './course.types';

/**
 * Risk seviyesi
 */
export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';

/**
 * Trend
 */
export type Trend = 'Improving' | 'Stable' | 'Deteriorating';

// ─────────────────────────────────────────────────────────────────────────────
// STUDENT REPORTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Öğrenci yoklama raporu
 * Backend: StudentAttendanceReportDto
 */
export interface StudentAttendanceReport {
  studentId: number;
  studentName: string;
  studentNumber: string;
  departmentName: string;
  totalCourses: number;
  overallAttendanceRate: number;
  riskCourses: number;
  courseReports: StudentCourseReport[];
}

/**
 * Öğrenci ders raporu
 * Backend: StudentCourseDetailReportDto
 */
export interface StudentCourseReport {
  courseId: number;
  courseName: string;
  courseCode: string;
  teacherName: string;
  courseType: string;
  totalTheoreticalSessions: number;
  attendedTheoreticalSessions: number;
  theoreticalAttendanceRate: number;
  theoreticalAbsenceLimit?: number;
  remainingTheoreticalAbsences: number;
  totalPracticalSessions: number;
  attendedPracticalSessions: number;
  practicalAttendanceRate: number;
  practicalAbsenceLimit?: number;
  remainingPracticalAbsences: number;
  overallAttendanceRate: number;
  isAtRisk: boolean;
  riskLevel: RiskLevel;
  trend: Trend;
}

/**
 * Öğrenci oturum detayı
 * Backend: StudentSessionDetailDto
 */
export interface StudentSessionDetail {
  sessionId: number;
  sessionDate: string;
  sessionType: SessionType;
  classroomName: string;
  startTime: string;
  endTime: string;
  isPresent: boolean;
  isExcused: boolean;
  attendanceTime?: string;
  isLocationValid?: boolean;
  distanceFromClassroom?: number;
}

/**
 * Riskli öğrenci detayı
 * Backend: StudentAtRiskDetailDto
 */
export interface StudentAtRiskDetail {
  studentId: number;
  studentName: string;
  studentNumber: string;
  departmentName: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  sessionType: SessionType;
  totalSessions: number;
  attendedSessions: number;
  absenceLimit: number;
  remainingAbsences: number;
  attendanceRate: number;
  riskLevel: RiskLevel;
}

// ─────────────────────────────────────────────────────────────────────────────
// COURSE REPORTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Ders yoklama raporu
 * Backend: CourseAttendanceReportDto
 */
export interface CourseAttendanceReport {
  courseId: number;
  courseName: string;
  courseCode: string;
  courseType: string;
  teacherId: number;
  teacherName: string;
  departmentName: string;
  totalStudents: number;
  totalSessions: number;
  theoreticalSessions: number;
  practicalSessions: number;
  overallAttendanceRate: number;
  theoreticalAttendanceRate: number;
  practicalAttendanceRate: number;
  studentsAtRisk: number;
  sessionReports: SessionReport[];
}

/**
 * Oturum raporu
 * Backend: SessionReportDto
 */
export interface SessionReport {
  sessionId: number;
  sessionDate: string;
  sessionType: SessionType;
  classroomName: string;
  startTime: string;
  endTime: string;
  totalStudents: number;
  presentStudents: number;
  absentStudents: number;
  excusedStudents: number;
  attendanceRate: number;
}

/**
 * Ders risk analizi
 * Backend: CourseRiskAnalysisDto
 */
export interface CourseRiskAnalysis {
  courseId: number;
  courseName: string;
  courseCode: string;
  totalStudents: number;
  studentsAtRisk: number;
  criticalRiskCount: number;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  riskStudents: RiskStudent[];
}

/**
 * Riskli öğrenci
 * Backend: RiskStudentDto
 */
export interface RiskStudent {
  studentId: number;
  studentName: string;
  studentNumber: string;
  theoreticalAttendanceRate: number;
  practicalAttendanceRate: number;
  remainingTheoreticalAbsences: number;
  remainingPracticalAbsences: number;
  riskLevel: RiskLevel;
  trend: Trend;
}

// ─────────────────────────────────────────────────────────────────────────────
// TEACHER REPORTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Öğretmen ders özeti
 * Backend: TeacherCourseOverviewDto
 */
export interface TeacherCourseOverview {
  teacherId: number;
  teacherName: string;
  departmentName: string;
  totalCourses: number;
  totalStudents: number;
  totalSessions: number;
  overallAttendanceRate: number;
  studentsAtRisk: number;
  courses: TeacherCourseItem[];
}

/**
 * Öğretmen ders öğesi
 */
export interface TeacherCourseItem {
  courseId: number;
  courseName: string;
  courseCode: string;
  studentCount: number;
  sessionCount: number;
  attendanceRate: number;
  studentsAtRisk: number;
}

/**
 * Öğretmen oturum özeti
 * Backend: TeacherSessionSummaryDto
 */
export interface TeacherSessionSummary {
  sessionId: number;
  courseName: string;
  courseCode: string;
  sessionDate: string;
  sessionType: SessionType;
  attendanceRate: number;
  presentCount: number;
  totalCount: number;
}

/**
 * Öğretmen risk özeti
 * Backend: TeacherRiskSummaryDto
 */
export interface TeacherRiskSummary {
  teacherId: number;
  teacherName: string;
  totalStudentsAtRisk: number;
  criticalRiskCount: number;
  highRiskCount: number;
  courseRiskSummaries: CourseRiskSummary[];
}

/**
 * Ders risk özeti
 */
export interface CourseRiskSummary {
  courseId: number;
  courseName: string;
  courseCode: string;
  studentsAtRisk: number;
  criticalCount: number;
  highCount: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN REPORTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Admin genel rapor
 * Backend: AdminReportDto
 */
export interface AdminReport {
  departmentId: number;
  departmentName: string;
  facultyName: string;
  totalCourses: number;
  totalStudents: number;
  totalTeachers: number;
  totalSessions: number;
  overallAttendanceRate: number;
  studentsAtRisk: number;
  pendingExcuses: number;
  courseOverviews: AdminCourseOverview[];
}

/**
 * Admin ders özeti
 * Backend: AdminCourseOverviewDto
 */
export interface AdminCourseOverview {
  courseId: number;
  courseName: string;
  courseCode: string;
  teacherName: string;
  studentCount: number;
  sessionCount: number;
  attendanceRate: number;
  studentsAtRisk: number;
  lastSessionDate?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// SESSION DETAILED REPORTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Detaylı oturum raporu
 * Backend: DetailedSessionReportDto
 */
export interface DetailedSessionReport {
  sessionId: number;
  courseName: string;
  courseCode: string;
  teacherName: string;
  sessionDate: string;
  sessionType: SessionType;
  classroomName: string;
  buildingName: string;
  startTime: string;
  endTime: string;
  totalStudents: number;
  presentStudents: number;
  absentStudents: number;
  excusedStudents: number;
  lateStudents: number;
  attendanceRate: number;
  attendanceDetails: SessionStudentDetail[];
}

/**
 * Oturum öğrenci detayı
 * Backend: SessionStudentDetailDto
 */
export interface SessionStudentDetail {
  studentId: number;
  studentName: string;
  studentNumber: string;
  isPresent: boolean;
  isExcused: boolean;
  isLate: boolean;
  attendanceTime?: string;
  isLocationValid?: boolean;
  distanceFromClassroom?: number;
  excuseReason?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// REPORT FILTERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Rapor filtresi
 * Backend: ReportFilterDto
 */
export interface ReportFilter {
  startDate?: string;
  endDate?: string;
  courseId?: number;
  teacherId?: number;
  studentId?: number;
  departmentId?: number;
  facultyId?: number;
  sessionType?: SessionType;
  riskLevel?: RiskLevel;
}
