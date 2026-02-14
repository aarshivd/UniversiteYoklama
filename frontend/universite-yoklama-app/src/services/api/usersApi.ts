import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  UserListItem,
  UpdateUserDto,
  Teacher,
  Student,
  Admin,
  UserFilter,
} from '@/types/user.types';

// ═══════════════════════════════════════════════════════════════════════════════
// USERS API - /api/users endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export interface AdminCreateUserDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  userType: 'Student' | 'Teacher';
  studentNumber?: string;
}

export const usersApi = {
  /**
   * Admin tarafından kullanıcı oluştur (Student veya Teacher)
   * Fakülte/bölüm bilgileri backend'de JWT'den otomatik alınır
   * POST /api/users/create
   */
  async create(dto: AdminCreateUserDto): Promise<UserListItem> {
    const { data } = await apiClient.post<ApiResponse<UserListItem>>('/users/create', dto);
    return data.data!;
  },

  /**
   * Kullanıcıları getir (rol bazlı filtreleme backend'de)
   * GET /api/users
   */
  async getAll(filter?: UserFilter): Promise<UserListItem[]> {
    const params = new URLSearchParams();
    if (filter?.userType) params.append('userType', filter.userType);
    if (filter?.departmentId) params.append('departmentId', filter.departmentId.toString());
    if (filter?.facultyId) params.append('facultyId', filter.facultyId.toString());
    if (filter?.isActive !== undefined) params.append('isActive', filter.isActive.toString());
    if (filter?.search) params.append('search', filter.search);

    const url = params.toString() ? `/users?${params.toString()}` : '/users';
    const { data } = await apiClient.get<ApiResponse<UserListItem[]>>(url);
    return data.data || [];
  },

  /**
   * Tüm öğretmenleri getir (Admin/Teacher)
   * GET /api/users/teachers
   */
  async getTeachers(): Promise<Teacher[]> {
    const { data } = await apiClient.get<ApiResponse<Teacher[]>>('/users/teachers');
    return data.data || [];
  },

  /**
   * Tüm öğrencileri getir (Admin/Teacher)
   * GET /api/users/students
   */
  async getStudents(): Promise<Student[]> {
    const { data } = await apiClient.get<ApiResponse<Student[]>>('/users/students');
    return data.data || [];
  },

  /**
   * Tüm adminleri getir (Admin)
   * GET /api/users/admins
   */
  async getAdmins(): Promise<Admin[]> {
    const { data } = await apiClient.get<ApiResponse<Admin[]>>('/users/admins');
    return data.data || [];
  },

  /**
   * Bölüme göre kullanıcıları getir (Admin)
   * GET /api/users/department/{departmentId}
   */
  async getByDepartment(departmentId: number): Promise<UserListItem[]> {
    const { data } = await apiClient.get<ApiResponse<UserListItem[]>>(
      `/users/department/${departmentId}`
    );
    return data.data || [];
  },

  /**
   * Kullanıcı güncelle (Admin)
   * PUT /api/users/{id}
   */
  async update(id: number, dto: UpdateUserDto): Promise<UserListItem> {
    const { data } = await apiClient.put<ApiResponse<UserListItem>>(`/users/${id}`, dto);
    return data.data!;
  },

  /**
   * Kullanıcı sil (soft delete) (Admin)
   * DELETE /api/users/{id}
   */
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/users/${id}`);
  },
};

export default usersApi;
