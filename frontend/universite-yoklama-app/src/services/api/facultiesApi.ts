import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  Faculty,
  FacultyDetail,
  FacultyWithDepartments,
  CreateFacultyDto,
  UpdateFacultyDto,
  Department,
} from '@/types/faculty.types';

// ═══════════════════════════════════════════════════════════════════════════════
// FACULTIES API - /api/faculties endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const facultiesApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // PUBLIC ENDPOINTS (AllowAnonymous)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Tüm fakülteleri getir
   * GET /api/faculties
   */
  async getAll(): Promise<Faculty[]> {
    const { data } = await apiClient.get<ApiResponse<Faculty[]>>('/faculties');
    return data.data || [];
  },

  /**
   * Fakülte detayını bölümlerle birlikte getir
   * GET /api/faculties/{id}/with-departments
   */
  async getWithDepartments(id: number): Promise<FacultyWithDepartments> {
    const { data } = await apiClient.get<ApiResponse<FacultyWithDepartments>>(
      `/faculties/${id}/with-departments`
    );
    return data.data!;
  },

  /**
   * Fakülteye ait bölümleri getir
   * GET /api/faculties/{facultyId}/departments
   */
  async getDepartments(facultyId: number): Promise<Department[]> {
    const { data } = await apiClient.get<ApiResponse<Department[]>>(
      `/faculties/${facultyId}/departments`
    );
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // ADMIN ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Fakülte oluştur (Admin)
   * POST /api/faculties
   */
  async create(dto: CreateFacultyDto): Promise<Faculty> {
    const { data } = await apiClient.post<ApiResponse<Faculty>>('/faculties', dto);
    return data.data!;
  },

  /**
   * Fakülte güncelle (Admin)
   * PUT /api/faculties/{id}
   */
  async update(id: number, dto: UpdateFacultyDto): Promise<Faculty> {
    const { data } = await apiClient.put<ApiResponse<Faculty>>(`/faculties/${id}`, dto);
    return data.data!;
  },

  /**
   * Fakülte sil (soft delete) (Admin)
   * DELETE /api/faculties/{id}
   */
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/faculties/${id}`);
  },
};

export default facultiesApi;
