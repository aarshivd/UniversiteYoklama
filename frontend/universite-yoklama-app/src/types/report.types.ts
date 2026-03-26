// ═══════════════════════════════════════════════════════════════════════════════
// REPORT TYPES - Rapor Tipleri
// Backend: ReportDTOs.cs karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

import type { SessionType } from './course.types';

/**
 * Risk seviyesi
 */
export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical' | 'Warning' | 'Exceeded';

/**
 * Trend
 */
export type Trend = 'Improving' | 'Stable' | 'Deteriorating';

// ─────────────────────────────────────────────────────────────────────────────
// STUDENT REPORTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Öğrenci ders yoklama raporu (per-course)
 * Backend: StudentAttendanceReportDto
 * GET /reports/student/{id}/all-courses → List<StudentAttendanceReportDto>
 */
export interface StudentCourseReport {
  studentId: number;
  studentName: string;
  studentNumber: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  courseType: string;
  teacherName: string;
  totalSessions: number;
  totalTheoreticalSessions: number;
  totalPracticalSessions: number;
  attendedSessions: number;
  attendedTheoreticalSessions: number;
  attendedPracticalSessions: number;
  missedSessions: number;
  missedTheoreticalSessions: number;
  missedPracticalSessions: number;
  validLocationAttendance: number;
  invalidLocationAttendance: number;
  attendancePercentage: number;
  theoreticalAttendancePercentage: number;
  practicalAttendancePercentage: number;
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  remainingTheoreticalAbsences: number;
  remainingPracticalAbsences: number;
  status: string;
  theoreticalStatus: string;
  practicalStatus: string;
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
 * Riskli öğrenci detayı — ders/oturum tipi bazlı satırlar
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
  sessionType: string;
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
  departmentName?: string;
  totalStudents: number;
  totalSessions: number;
  totalTheoreticalSessions: number;
  totalPracticalSessions: number;
  averageAttendanceRate: number;
  theoreticalAttendanceRate: number;
  practicalAttendanceRate: number;
  studentsAtRisk: number;
  sessionReports?: SessionReport[];
  studentSummaries?: StudentSummary[];
}

/**
 * Öğrenci özet bilgisi
 * Backend: StudentSummaryDto
 */
export interface StudentSummary {
  studentId: number;
  studentName: string;
  studentNumber: string;
  attendedSessions: number;
  totalSessions: number;
  attendancePercentage: number;
  attendedTheoreticalSessions: number;
  totalTheoreticalSessions: number;
  theoreticalAttendancePercentage: number;
  attendedPracticalSessions: number;
  totalPracticalSessions: number;
  practicalAttendancePercentage: number;
  status: string;
  lastAttendance?: string;
  isAtRisk: boolean;
  riskType?: string;
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  theoreticalRemainingAbsences?: number;
  practicalRemainingAbsences?: number;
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
  courseCode: string;
  courseName: string;
  // Backend CourseRiskAnalysisDto fields
  totalEnrolledStudents?: number;
  studentsAtRisk: number;
  studentsAtCriticalRisk?: number;
  riskPercentage?: number;
  riskStudents: RiskStudent[];
  // Legacy frontend fields (geriye uyumluluk)
  totalStudents?: number;
  criticalRiskCount?: number;
  highRiskCount?: number;
  mediumRiskCount?: number;
  lowRiskCount?: number;
}

/**
 * Riskli öğrenci
 * Backend: RiskStudentDto
 */
export interface RiskStudent {
  studentId: number;
  studentName: string;
  studentNumber: string;
  // Backend RiskStudentDto fields
  courseId?: number;
  courseName?: string;
  theoreticalAbsences?: number;
  practicalAbsences?: number;
  theoreticalLimit?: number;
  practicalLimit?: number;
  theoreticalRiskLevel?: string;
  practicalRiskLevel?: string;
  overallRiskLevel?: string;
  lastAttendanceDate?: string;
  // Legacy frontend fields (geriye uyumluluk)
  theoreticalAttendanceRate?: number;
  practicalAttendanceRate?: number;
  remainingTheoreticalAbsences?: number;
  remainingPracticalAbsences?: number;
  riskLevel?: RiskLevel;
  trend?: Trend;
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
  startTime: string;
  endTime: string;
  attendanceStartTime?: string;
  attendanceEndTime?: string;
  attendedStudentsCount: number;
  enrolledStudentsCount: number;
  sessionType: SessionType;
  classroomName: string;
  buildingName: string;
  isCompleted: boolean;
  examSessionId?: number;
  examType?: string;
  examTypeName?: string;
}

/**
 * Öğretmen risk özeti
 * Backend: TeacherRiskSummaryDto
 */
export interface TeacherRiskSummary {
  teacherId: number;
  teacherName?: string;
  totalCourses?: number;
  totalStudents?: number;
  totalRiskStudents: number;
  totalStudentsAtRisk?: number;
  criticalRiskCount: number;
  highRiskCount: number;
  courseRisks: CourseRiskAnalysis[];
  courseRiskSummaries?: CourseRiskSummary[];
}

/**
 * Ders risk özeti (frontend uyumluluk)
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
  facultyName?: string;
  totalCourses: number;
  totalStudents: number;
  totalTeachers: number;
  totalSessions: number;
  overallAttendanceRate: number;
  studentsAtRisk: number;
  pendingExcuses: number;
  courseOverviews?: AdminCourseOverview[];
  dailyAttendance?: Array<{
    date: string;
    totalSessions: number;
    totalAttendance: number;
    attendanceRate: number;
  }>;
}

/**
 * Admin ders özeti
 * Backend: AdminCourseOverviewDto
 */
export interface AdminCourseOverview {
  courseId: number;
  courseName: string;
  courseCode: string;
  courseType: string;
  teacherName: string;
  departmentName: string;
  enrolledStudentsCount: number;
  totalSessionsCount: number;
  completedSessionsCount: number;
  plannedTotalSessionsCount: number;
  attendanceRate: number;
  studentsAtRisk: number;
  lastSessionDate?: string;
}

/**
 * Ders oturum özeti
 * Backend: CourseSessionSummaryDto
 */
export interface CourseSessionSummary {
  sessionId: number;
  courseName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  attendanceStartTime?: string;
  attendanceEndTime?: string;
  attendedStudentsCount: number;
  enrolledStudentsCount: number;
  sessionType: string;
  classroomName: string;
  buildingName: string;
  isCompleted: boolean;
  examSessionId?: number;
  examType?: string;
  examTypeName?: string;
}

/**
 * Oturum yoklama raporu
 * Backend: SessionAttendanceReportDto
 */
export interface SessionAttendanceReport {
  sessionId: number;
  courseName: string;
  courseCode: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  attendanceStartTime: string;
  attendanceEndTime: string;
  sessionType: string;
  classroomName: string;
  buildingName: string;
  teacherName: string;
  enrolledStudentsCount: number;
  attendedStudentsCount: number;
  absentStudentsCount: number;
  outOfClassStudentsCount: number;
  excusedStudentsCount: number;
  attendanceRate: number;
  studentAttendances: SessionStudentAttendanceItem[];
}

/**
 * Oturum öğrenci yoklama bilgisi
 * Backend: SessionStudentAttendanceDetailDto
 */
export interface SessionStudentAttendanceItem {
  recordId: number;
  studentId: number;
  studentNumber: string;
  studentName: string;
  isPresent: boolean;
  attendanceTime?: string;
  isLocationValid: boolean;
  distanceFromClassroom?: number;
  attendanceStatus: string;
  isExcused: boolean;
  excuseReason?: string;
  excuseStatus?: string;
  attemptCount: number;
  lastAttemptTime?: string;
  lastFailureReason?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// SESSION DETAILED REPORTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Detaylı oturum raporu
 * Backend: DetailedSessionReportDto
 * GET /reports/session/{id}/detailed
 */
export interface DetailedSessionReport {
  sessionId: number;
  sessionCode: string;
  sessionType: string;
  sessionDate: string;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  startTime: string;          // ISO DateTime string from backend
  endTime: string;            // ISO DateTime string from backend
  courseId: number;
  courseName: string;
  courseCode: string;
  teacherName: string;
  totalEnrolled: number;
  totalPresent: number;
  totalAbsent: number;
  validLocationCount: number;
  invalidLocationCount: number;
  attendanceRate: number;
  studentsAttendance: SessionStudentAttendance[];
}

/**
 * Oturum öğrenci yoklama detayı
 * Backend: SessionStudentAttendanceDto
 */
export interface SessionStudentAttendance {
  studentId: number;
  studentName: string;
  studentNumber: string;
  checkinTime?: string;       // ISO DateTime string from backend
  isPresent: boolean;
  isValidLocation?: boolean;
  distanceFromClassroom?: number;
  attendanceStatus: string;   // "Attended" | "NotAttended" | "Late" | "Excused"
  notAttendedReason?: string;
  isAtRiskInCourse: boolean;
  totalAbsencesInCourse: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// FACULTY COMPLETE REPORT (SuperAdmin PDF/Excel Export)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fakülte tam kapsamlı rapor
 * Backend: FacultyCompleteReportDto
 * GET /superadmin/reports/complete
 */
export interface FacultyCompleteReport {
  facultyName: string;
  totalDepartments: number;
  totalCourses: number;
  totalStudents: number;
  totalTeachers: number;
  totalSessions: number;
  overallAttendanceRate: number;
  totalStudentsAtRisk: number;
  departments: DepartmentCompleteReport[];
}

/**
 * Bölüm tam kapsamlı rapor
 * Backend: DepartmentCompleteReportDto
 */
export interface DepartmentCompleteReport {
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  courseCount: number;
  studentCount: number;
  teacherCount: number;
  totalSessions: number;
  attendanceRate: number;
  studentsAtRisk: number;
  courses: CourseCompleteReport[];
}

/**
 * Ders tam kapsamlı rapor
 * Backend: CourseCompleteReportDto
 */
export interface CourseCompleteReport {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  teacherName: string;
  studentCount: number;
  totalSessions: number;
  attendanceRate: number;
  studentsAtRisk: number;
  lastSessionDate?: string;
  sessions: SessionSummaryReport[];
}

/**
 * Oturum özet rapor
 * Backend: CourseSessionSummaryForReportDto
 */
export interface SessionSummaryReport {
  sessionId: number;
  sessionDate: string;
  startTime: string;
  endTime: string;
  sessionType: string;
  classroomName: string;
  enrolledStudents: number;
  attendedStudents: number;
  attendanceRate: number;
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
  semesterId?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// EXAM ATTENDANCE REPORTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sınav yoklama raporu
 * Backend: ExamAttendanceReportDto
 */
export interface ExamAttendanceReport {
  examSessionId: number;
  courseId: number;
  attendanceSessionId?: number;
  courseName: string;
  courseCode: string;
  examType: string;
  examTypeName: string;
  examDate: string;
  timeRange: string;
  classroomName: string;
  teacherName?: string;
  enrolledCount: number;
  attendedCount: number;
  attendanceRate: number;
  isFinalized: boolean;
  outOfClassCount: number;
  excusedCount: number;
  students: ExamStudentAttendance[];
}

/**
 * Sınav öğrenci yoklama bilgisi
 * Backend: ExamStudentAttendanceDto
 */
export interface ExamStudentAttendance {
  studentNumber: string;
  studentName: string;
  isPresent: boolean;
  attendanceTime?: string;
  status: string;
  isLocationValid: boolean;
  distanceFromClassroom?: number;
  isExcused: boolean;
  excuseReason?: string;
  excuseStatus?: string;
}
