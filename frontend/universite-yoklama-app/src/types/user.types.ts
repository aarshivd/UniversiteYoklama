
import type { UserRole } from '@/utils/constants';

export type { UserRole };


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


export interface UpdateUserDto {
  email: string;
  firstName: string;
  lastName: string;
  studentNumber?: string;
  facultyId?: number;
  departmentId?: number;
}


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
  profilePhotoUpdatedAt?: string | null;
}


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


export interface AlfaAdmin {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  isActive?: boolean;
  managedFacultyCount?: number;
}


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


export interface ToggleUserStatusDto {
  userId: number;
  isActive: boolean;
  note?: string;
}


export interface UserStatusResult {
  success: boolean;
  message?: string;
  userId: number;
  newStatus: boolean;
}


export interface UserFilter {
  userType?: UserRole;
  departmentId?: number;
  facultyId?: number;
  isActive?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
}

