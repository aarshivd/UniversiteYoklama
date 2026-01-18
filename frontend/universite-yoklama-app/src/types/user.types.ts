// ═══════════════════════════════════════════════════════════════════════════════
// USER TYPES - Kullanıcı Yönetimi Tipleri
// Backend: FacultyDTOs.cs (UserListDto, UpdateUserDto) karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

// Import UserRole from constants (single source of truth)
import type { UserRole } from '@/utils/constants';

// Re-export for external use
export type { UserRole };

/**
 * Kullanıcı listesi
 * Backend: UserListDto
 */
export interface UserListItem {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  userType: UserRole;
  studentNumber?: string;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  isActive: boolean;
  isEmailVerified: boolean;
  createdDate: string;
}

/**
 * Kullanıcı güncelleme
 * Backend: UpdateUserDto
 */
export interface UpdateUserDto {
  email: string;
  firstName: string;
  lastName: string;
  studentNumber?: string;
  facultyId?: number;
  departmentId?: number;
}

/**
 * Öğretmen detay
 * Backend: TeacherDto
 */
export interface Teacher {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  courseCount?: number;
  isActive?: boolean;
}

/**
 * Öğrenci detay
 * Backend: StudentDto
 */
export interface Student {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  studentNumber: string;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  enrolledCourseCount?: number;
  isActive?: boolean;
}

/**
 * Admin detay
 * Backend: AdminDto
 */
export interface Admin {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  isActive?: boolean;
}

/**
 * SuperAdmin detay
 * Backend: SuperAdminDto
 */
export interface SuperAdmin {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  facultyId: number;
  facultyName: string;
  departmentId?: number;
  departmentName?: string;
  isActive?: boolean;
  managedDepartmentCount?: number;
}

/**
 * AlfaAdmin detay
 * Backend: AlfaAdminDto
 */
export interface AlfaAdmin {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  isActive?: boolean;
  managedFacultyCount?: number;
}

/**
 * Kullanıcı yönetimi detay
 * Backend: UserManagementDto
 */
export interface UserManagement {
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
 * Kullanıcı durumu değiştirme
 * Backend: ToggleUserStatusDto
 */
export interface ToggleUserStatusDto {
  userId: number;
  isActive: boolean;
  note?: string;
}

/**
 * Kullanıcı durumu sonucu
 * Backend: UserStatusResultDto
 */
export interface UserStatusResult {
  success: boolean;
  message?: string;
  userId: number;
  newStatus: boolean;
}

/**
 * Kullanıcı filtresi
 */
export interface UserFilter {
  userType?: UserRole;
  departmentId?: number;
  facultyId?: number;
  isActive?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
}
