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
 * Öğrenci devamsızlık limiti
 */
export interface StudentAbsenceLimit {
  studentId: number;
  studentName: string;
  studentNumber: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  sessionType: 'Theoretical' | 'Practical';
  totalSessions: number;
  attendedSessions: number;
  absenceLimit: number;
  currentAbsences: number;
  remainingAbsences: number;
  isAtRisk: boolean;
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
}

/**
 * Ders devamsızlık limitleri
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
 */
export interface SystemStatistics {
  totalUsers: number;
  activeUsers: number;
  totalFaculties: number;
  totalDepartments: number;
  totalCourses: number;
  totalClassrooms: number;
  totalSessions: number;
  totalAttendanceRecords: number;
  pendingExcuses: number;
  pendingDeviceRequests: number;
  overallAttendanceRate: number;
  lastUpdated: string;
}
