import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  Classroom,
  CreateClassroomDto,
  UpdateClassroomDto,
} from '@/types/classroom.types';

// ═══════════════════════════════════════════════════════════════════════════════
// CLASSROOMS API - /api/classrooms endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const classroomsApi = {
  /**
   * Tüm derslikleri getir (bölüm bazlı)
   * GET /api/classrooms
   */
  async getAll(): Promise<Classroom[]> {
    const { data } = await apiClient.get<ApiResponse<Classroom[]>>('/classrooms');
    return data.data || [];
  },

  /**
   * Derslik detayı getir
   * GET /api/classrooms/{id}
   */
  async getById(id: number): Promise<Classroom> {
    const { data } = await apiClient.get<ApiResponse<Classroom>>(`/classrooms/${id}`);
    return data.data!;
  },

  /**
   * Derslik oluştur (Admin)
   * POST /api/classrooms
   */
  async create(dto: CreateClassroomDto): Promise<Classroom> {
    const { data } = await apiClient.post<ApiResponse<Classroom>>('/classrooms', dto);
    return data.data!;
  },

  /**
   * Derslik güncelle (Admin)
   * PUT /api/classrooms/{id}
   */
  async update(id: number, dto: UpdateClassroomDto): Promise<Classroom> {
    const { data } = await apiClient.put<ApiResponse<Classroom>>(`/classrooms/${id}`, dto);
    return data.data!;
  },

  /**
   * Derslik sil (Admin)
   * DELETE /api/classrooms/{id}
   */
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/classrooms/${id}`);
  },
};

export default classroomsApi;
