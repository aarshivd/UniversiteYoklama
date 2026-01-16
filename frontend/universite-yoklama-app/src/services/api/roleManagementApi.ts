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

// ═══════════════════════════════════════════════════════════════════════════════
// ROLE MANAGEMENT API - /api/rolemanagement endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const roleManagementApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // USER MANAGEMENT (AdminOrAbove)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Kullanıcı detayı getir (AdminOrAbove)
   * GET /api/rolemanagement/users/{userId}
   */
  async getUserDetails(userId: number): Promise<UserManagementDetail> {
    const { data } = await apiClient.get<ApiResponse<UserManagementDetail>>(
      `/rolemanagement/users/${userId}`
    );
    return data.data!;
  },

  /**
   * Kullanıcı durumunu değiştir (AdminOrAbove)
   * POST /api/rolemanagement/users/toggle-status
   */
  async toggleUserStatus(dto: ToggleUserStatusDto): Promise<UserStatusResult> {
    const { data } = await apiClient.post<ApiResponse<UserStatusResult>>(
      '/rolemanagement/users/toggle-status',
      dto
    );
    return data.data!;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // SUPERADMIN OPERATIONS (SuperAdminOrAbove)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Rol dağılımı (SuperAdminOrAbove)
   * GET /api/rolemanagement/role-distribution
   */
  async getRoleDistribution(): Promise<UserRoleDistribution> {
    const { data } = await apiClient.get<ApiResponse<UserRoleDistribution>>(
      '/rolemanagement/role-distribution'
    );
    return data.data!;
  },

  /**
   * Yükseltme uygunluğu kontrol (SuperAdminOrAbove)
   * GET /api/rolemanagement/users/{userId}/can-promote/{targetRole}
   */
  async canPromote(userId: number, targetRole: string): Promise<boolean> {
    const { data } = await apiClient.get<ApiResponse<boolean>>(
      `/rolemanagement/users/${userId}/can-promote/${targetRole}`
    );
    return data.data || false;
  },

  /**
   * Öğretmeni Admin'e yükselt (SuperAdminOnly)
   * POST /api/rolemanagement/promote/teacher-to-admin
   */
  async promoteTeacherToAdmin(dto: PromoteToAdminDto): Promise<RoleChangeResult> {
    const { data } = await apiClient.post<ApiResponse<RoleChangeResult>>(
      '/rolemanagement/promote/teacher-to-admin',
      dto
    );
    return data.data!;
  },

  /**
   * Admin'i Öğretmen'e düşür (SuperAdminOnly)
   * POST /api/rolemanagement/demote/admin-to-teacher
   */
  async demoteAdminToTeacher(dto: DemoteToTeacherDto): Promise<RoleChangeResult> {
    const { data } = await apiClient.post<ApiResponse<RoleChangeResult>>(
      '/rolemanagement/demote/admin-to-teacher',
      dto
    );
    return data.data!;
  },

  /**
   * Fakülte öğretmenlerini getir (SuperAdminOnly)
   * GET /api/rolemanagement/faculty/teachers
   */
  async getFacultyTeachers(): Promise<FacultyTeacher[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyTeacher[]>>(
      '/rolemanagement/faculty/teachers'
    );
    return data.data || [];
  },

  /**
   * Fakülte adminlerini getir (SuperAdminOnly)
   * GET /api/rolemanagement/faculty/admins
   */
  async getFacultyAdmins(): Promise<FacultyAdmin[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyAdmin[]>>(
      '/rolemanagement/faculty/admins'
    );
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // ALFAADMIN OPERATIONS (AlfaAdminOnly)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Admin'i SuperAdmin'e yükselt (AlfaAdminOnly)
   * POST /api/rolemanagement/promote/admin-to-superadmin
   */
  async promoteAdminToSuperAdmin(dto: PromoteToSuperAdminDto): Promise<RoleChangeResult> {
    const { data } = await apiClient.post<ApiResponse<RoleChangeResult>>(
      '/rolemanagement/promote/admin-to-superadmin',
      dto
    );
    return data.data!;
  },

  /**
   * SuperAdmin'i Admin'e düşür (AlfaAdminOnly)
   * POST /api/rolemanagement/demote/superadmin-to-admin
   */
  async demoteSuperAdminToAdmin(dto: DemoteToAdminDto): Promise<RoleChangeResult> {
    const { data } = await apiClient.post<ApiResponse<RoleChangeResult>>(
      '/rolemanagement/demote/superadmin-to-admin',
      dto
    );
    return data.data!;
  },

  /**
   * Tüm SuperAdmin'leri getir (AlfaAdminOnly)
   * GET /api/rolemanagement/superadmins
   */
  async getSuperAdmins(): Promise<SuperAdminListItem[]> {
    const { data } = await apiClient.get<ApiResponse<SuperAdminListItem[]>>(
      '/rolemanagement/superadmins'
    );
    return data.data || [];
  },

  /**
   * Tüm Admin'leri getir (AlfaAdminOnly)
   * GET /api/rolemanagement/admins
   */
  async getAdmins(): Promise<FacultyAdmin[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyAdmin[]>>(
      '/rolemanagement/admins'
    );
    return data.data || [];
  },
};

export default roleManagementApi;
