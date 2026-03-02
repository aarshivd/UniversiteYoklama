// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN TYPES - Admin Yönetimi Tipleri
// Backend: RoleManagementDTOs.cs karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

import type { UserRole } from './user.types';

// ─────────────────────────────────────────────────────────────────────────────
// ROLE MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Öğretmeni Admin'e yükselt
 * Backend: PromoteToAdminDto
 */
export interface PromoteToAdminDto {
  teacherId: number;
  departmentId: number;
  note?: string;
}

/**
 * Admin'i Öğretmen'e düşür
 * Backend: DemoteToTeacherDto
 */
export interface DemoteToTeacherDto {
  adminId: number;
  note?: string;
}

/**
 * Admin'i SuperAdmin'e yükselt
 * Backend: PromoteToSuperAdminDto
 */
export interface PromoteToSuperAdminDto {
  adminId: number;
  facultyId: number;
  note?: string;
}

/**
 * SuperAdmin'i Admin'e düşür
 * Backend: DemoteToAdminDto
 */
export interface DemoteToAdminDto {
  superAdminId: number;
  departmentId: number;
  note?: string;
}

/**
 * Rol değişikliği sonucu
 * Backend: RoleChangeResultDto
 */
export interface RoleChangeResult {
  success: boolean;
  message?: string;
  userId: number;
  previousRole?: string;
  newRole?: string;
  changedAt?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// USER MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Kullanıcı yönetimi detay
 * Backend: UserManagementDto
 */
export interface UserManagementDetail {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  userType: UserRole;
  studentNumber?: string;
  isEmailVerified: boolean;
  isActive: boolean;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  createdDate: string;
  updatedDate: string;
  promotedBy?: number;
  promotedByName?: string;
  promotedDate?: string;
}

/**
 * Fakülte öğretmeni (yükseltme için)
 * Backend: FacultyTeacherDto
 */
export interface FacultyTeacher {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  departmentId?: number;
  departmentName?: string;
  courseCount: number;
  isActive: boolean;
  canPromoteToAdmin: boolean;
}

/**
 * Fakülte admin'i
 * Backend: FacultyAdminDto
 */
export interface FacultyAdmin {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  departmentId?: number;
  departmentName?: string;
  promotedDate?: string;
  promotedByName?: string;
  isActive: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// SUPERADMIN REPORTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fakülte yoklama özeti
 * Backend: FacultyAttendanceOverviewDto
 */
export interface FacultyAttendanceOverview {
  facultyId: number;
  facultyName: string;
  totalDepartments: number;
  totalCourses: number;
  totalStudents: number;
  totalTeachers: number;
  totalSessions: number;
  overallAttendanceRate: number;
  departmentSummaries: DepartmentAttendanceSummary[];
}

/**
 * Bölüm yoklama özeti
 * Backend: DepartmentAttendanceSummaryDto
 */
export interface DepartmentAttendanceSummary {
  departmentId: number;
  departmentName: string;
  departmentCode?: string;
  courseCount: number;
  studentCount: number;
  teacherCount: number;
  totalSessions: number;
  attendanceRate: number;
  studentsAtRisk: number;
  adminName?: string;
}

/**
 * Fakülte ders yoklama
 * Backend: FacultyCourseAttendanceDto
 */
export interface FacultyCourseAttendance {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  departmentId?: number;
  departmentName: string;
  teacherId?: number;
  teacherName: string;
  studentCount: number;
  totalSessions: number;
  attendanceRate: number;
  studentsAtRisk: number;
  lastSessionDate?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// ALFAADMIN REPORTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Üniversite yoklama özeti
 * Backend: UniversityAttendanceOverviewDto
 */
export interface UniversityAttendanceOverview {
  totalFaculties: number;
  totalDepartments: number;
  totalCourses: number;
  totalStudents: number;
  totalTeachers: number;
  totalAdmins: number;
  totalSuperAdmins: number;
  totalSessions: number;
  overallAttendanceRate: number;
  totalStudentsAtRisk: number;
  facultySummaries: FacultyAttendanceSummary[];
}

/**
 * Fakülte yoklama özeti (AlfaAdmin için)
 * Backend: FacultyAttendanceSummaryDto
 */
export interface FacultyAttendanceSummary {
  facultyId: number;
  facultyName: string;
  facultyCode?: string;
  deanName?: string;
  departmentCount: number;
  courseCount: number;
  studentCount: number;
  teacherCount: number;
  totalSessions: number;
  attendanceRate: number;
  studentsAtRisk: number;
  studentsExceeded: number;
  studentsContinuing: number;
}

/**
 * Kullanıcı rol dağılımı
 * Backend: UserRoleDistributionDto
 */
export interface UserRoleDistribution {
  totalUsers: number;
  studentCount: number;
  teacherCount: number;
  adminCount: number;
  superAdminCount: number;
  alfaAdminCount: number;
  activeUsers: number;
  inactiveUsers: number;
  unverifiedUsers: number;
}

/**
 * SuperAdmin listesi
 * Backend: SuperAdminListDto
 */
export interface SuperAdminListItem {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  facultyId?: number;
  facultyName?: string;
  promotedDate?: string;
  promotedByName?: string;
  isActive: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// ABSENCE LIMITS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Risk seviyeleri (Backend ile uyumlu)
 * Backend: AbsenceRiskLevel
 */
export type AbsenceRiskLevel = 'Safe' | 'Warning' | 'Critical' | 'Exceeded';

/**
 * Öğrenci devamsızlık limiti
 * Backend: StudentAbsenceLimitDto
 */
export interface StudentAbsenceLimit {
  studentId: number;
  studentNumber: string;
  studentName: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  // Teorik devamsızlık bilgileri
  theoreticalAbsenceLimit?: number;
  theoreticalTotalSessions: number;
  theoreticalAttendedSessions: number;
  theoreticalAbsences: number;
  theoreticalRemainingAbsences?: number;
  theoreticalRiskLevel: AbsenceRiskLevel;
  // Uygulama devamsızlık bilgileri
  practicalAbsenceLimit?: number;
  practicalTotalSessions: number;
  practicalAttendedSessions: number;
  practicalAbsences: number;
  practicalRemainingAbsences?: number;
  practicalRiskLevel: AbsenceRiskLevel;
  // Genel durum
  overallRiskLevel: AbsenceRiskLevel;
  isAtRisk: boolean;
}

/**
 * Ders devamsızlık limitleri
 * @deprecated Backend bu tipi dönmüyor. StudentAbsenceLimit[] kullanın.
 * NOT: /api/absenceLimits/course/{id} endpoint'i StudentAbsenceLimitDto[] döner
 */
export interface CourseAbsenceLimits {
  courseId: number;
  courseName: string;
  courseCode: string;
  theoreticalLimit?: number;
  practicalLimit?: number;
  studentsAtRisk: number;
  totalStudents: number;
}

/**
 * Riskli öğrenci
 * @deprecated Backend bu tipi dönmüyor. StudentAbsenceLimit[] kullanın.
 * NOT: /api/absenceLimits/at-risk endpoint'i StudentAbsenceLimitDto[] döner
 */
export interface AtRiskStudent {
  studentId: number;
  studentName: string;
  studentNumber: string;
  departmentName: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  sessionType: 'Theoretical' | 'Practical';
  attendanceRate: number;
  remainingAbsences: number;
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
}

// ─────────────────────────────────────────────────────────────────────────────
// SYSTEM STATISTICS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sistem istatistikleri
 * @deprecated Bu tip dashboard.types.ts'de tanımlı. O dosyadaki SystemStatistics'i kullanın.
 * NOT: index.ts dashboard.types.ts'deki versiyonu export ediyor.
 * Bu versiyon ek alanlar içerir: totalClassrooms, pendingDeviceRequests
 * Backend: SystemStatisticsDto
 */
export interface SystemStatistics {
  totalUsers: number;
  activeUsers: number;
  totalFaculties: number;
  totalDepartments: number;
  totalCourses: number;
  totalClassrooms?: number; // Backend'de yok, frontend için optional
  totalSessions: number;
  totalAttendanceRecords: number;
  pendingExcuses: number;
  pendingDeviceRequests?: number; // Backend'de yok, frontend için optional
  overallAttendanceRate: number;
  lastUpdated: string;
}
