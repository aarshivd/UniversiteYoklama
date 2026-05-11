import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  PromoteToAdminDto,
  DemoteToTeacherDto,
  PromoteToSuperAdminDto,
  DemoteToAdminDto,
  RoleChangeResult,
  UserManagementDetail,
  FacultyTeacher,
  FacultyAdmin,
  UserRoleDistribution,
  SuperAdminListItem,
} from '@/types/admin.types';
import type { ToggleUserStatusDto, UserStatusResult } from '@/types/user.types';


export const roleManagementApi = {

  
  async getUserDetails(userId: number): Promise<UserManagementDetail> {
    const { data } = await apiClient.get<ApiResponse<UserManagementDetail>>(
      `/rolemanagement/users/${userId}`
    );
    return data.data!;
  },

  
  async toggleUserStatus(dto: ToggleUserStatusDto): Promise<UserStatusResult> {
    const { data } = await apiClient.post<ApiResponse<UserStatusResult>>(
      '/rolemanagement/users/toggle-status',
      dto
    );
    return data.data!;
  },


  
  async getRoleDistribution(): Promise<UserRoleDistribution> {
    const { data } = await apiClient.get<ApiResponse<UserRoleDistribution>>(
      '/rolemanagement/role-distribution'
    );
    return data.data!;
  },

  
  async canPromote(userId: number, targetRole: string): Promise<boolean> {
    const { data } = await apiClient.get<ApiResponse<boolean>>(
      `/rolemanagement/users/${userId}/can-promote/${targetRole}`
    );
    return data.data || false;
  },

  
  async promoteTeacherToAdmin(dto: PromoteToAdminDto): Promise<RoleChangeResult> {
    const { data } = await apiClient.post<ApiResponse<RoleChangeResult>>(
      '/rolemanagement/promote/teacher-to-admin',
      dto
    );
    return data.data!;
  },

  
  async demoteAdminToTeacher(dto: DemoteToTeacherDto): Promise<RoleChangeResult> {
    const { data } = await apiClient.post<ApiResponse<RoleChangeResult>>(
      '/rolemanagement/demote/admin-to-teacher',
      dto
    );
    return data.data!;
  },

  
  async getFacultyTeachers(): Promise<FacultyTeacher[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyTeacher[]>>(
      '/rolemanagement/faculty/teachers'
    );
    return data.data || [];
  },

  
  async getFacultyAdmins(): Promise<FacultyAdmin[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyAdmin[]>>(
      '/rolemanagement/faculty/admins'
    );
    return data.data || [];
  },


  
  async promoteAdminToSuperAdmin(dto: PromoteToSuperAdminDto): Promise<RoleChangeResult> {
    const { data } = await apiClient.post<ApiResponse<RoleChangeResult>>(
      '/rolemanagement/promote/admin-to-superadmin',
      dto
    );
    return data.data!;
  },

  
  async demoteSuperAdminToAdmin(dto: DemoteToAdminDto): Promise<RoleChangeResult> {
    const { data } = await apiClient.post<ApiResponse<RoleChangeResult>>(
      '/rolemanagement/demote/superadmin-to-admin',
      dto
    );
    return data.data!;
  },

  
  async getSuperAdmins(): Promise<SuperAdminListItem[]> {
    const { data } = await apiClient.get<ApiResponse<SuperAdminListItem[]>>(
      '/rolemanagement/superadmins'
    );
    return data.data || [];
  },

  
  async getAdmins(): Promise<FacultyAdmin[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyAdmin[]>>(
      '/rolemanagement/admins'
    );
    return data.data || [];
  },
};

export default roleManagementApi;

