import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  Department,
  DepartmentDetail,
  CreateDepartmentDto,
  UpdateDepartmentDto,
} from '@/types/faculty.types';

// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENTS API - /api/departments endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const departmentsApi = {
  /**
   * Tüm bölümleri getir
   * Admin kendi bölümünü, diğerleri tüm aktif bölümleri görür
   * GET /api/departments
   */
  async getAll(facultyId?: number): Promise<Department[]> {
    const url = facultyId ? `/departments?facultyId=${facultyId}` : '/departments';
    const { data } = await apiClient.get<ApiResponse<Department[]>>(url);
    return data.data || [];
  },

  /**
   * Bölüm detayı getir
   * GET /api/departments/{id}
   */
  async getById(id: number): Promise<DepartmentDetail> {
    const { data } = await apiClient.get<ApiResponse<DepartmentDetail>>(`/departments/${id}`);
    return data.data!;
  },

  /**
   * Bölüm oluştur (Admin)
   * POST /api/departments
   */
  async create(dto: CreateDepartmentDto): Promise<Department> {
    const { data } = await apiClient.post<ApiResponse<Department>>('/departments', dto);
    return data.data!;
  },

  /**
   * Bölüm güncelle (Admin)
   * PUT /api/departments/{id}
   */
  async update(id: number, dto: UpdateDepartmentDto): Promise<Department> {
    const { data } = await apiClient.put<ApiResponse<Department>>(`/departments/${id}`, dto);
    return data.data!;
  },

  /**
   * Bölüm sil (soft delete) (Admin)
   * DELETE /api/departments/{id}
   */
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/departments/${id}`);
  },
};

export default departmentsApi;
