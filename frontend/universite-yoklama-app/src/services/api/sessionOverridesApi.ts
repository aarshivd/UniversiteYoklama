import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

// ═══════════════════════════════════════════════════════════════════════════════
// SESSION OVERRIDE TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export interface SessionOverride {
  id: number;
  sessionTemplateId: number;
  overrideDate: string; // YYYY-MM-DD
  overrideStartTime?: string; // HH:mm
  overrideEndTime?: string; // HH:mm
  overrideClassroomId?: number;
  overrideClassroomName?: string;
  overrideBuildingName?: string;
  overrideTeacherId?: number;
  isCancelled: boolean;
  notes?: string;
  isActive: boolean;
  createdDate: string;
  createdBy: number;
  createdByName?: string;
  courseCode?: string;
  courseName?: string;
  templateDayOfWeek?: number;
  templateStartTime?: string;
  templateEndTime?: string;
}

export interface SessionOverrideListItem {
  id: number;
  sessionTemplateId: number;
  overrideDate: string;
  courseCode: string;
  courseName: string;
  overrideClassroomId?: number;
  overrideClassroomName?: string;
  overrideStartTime?: string;
  overrideEndTime?: string;
  overrideTimeRange?: string;
  overrideTeacherId?: number;
  isCancelled: boolean;
  notes?: string;
  isActive: boolean;
}

export interface CreateSessionOverrideDto {
  sessionTemplateId: number;
  overrideDate: string; // YYYY-MM-DD
  overrideStartTime?: string; // HH:mm
  overrideEndTime?: string; // HH:mm
  overrideClassroomId?: number;
  overrideTeacherId?: number;
  notes?: string;
  isCancelled?: boolean;
}

export interface UpdateSessionOverrideDto {
  overrideStartTime?: string; // HH:mm
  overrideEndTime?: string; // HH:mm
  overrideClassroomId?: number;
  overrideTeacherId?: number;
  isCancelled?: boolean;
  notes?: string;
  isActive?: boolean;
}

export interface GetOverridesParams {
  sessionTemplateId?: number;
  courseId?: number;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════════
// API METHODS
// ═══════════════════════════════════════════════════════════════════════════════

export const sessionOverridesApi = {
  /**
   * Tüm haftalık oturum istisnalarını getir
   */
  async getAll(params?: GetOverridesParams): Promise<SessionOverrideListItem[]> {
    const { data } = await apiClient.get<ApiResponse<SessionOverrideListItem[]>>(
      '/sessionoverrides',
      { params }
    );
    return data.data || [];
  },

  /**
   * Belirli bir haftalık istisna detayını getir
   */
  async getById(id: number): Promise<SessionOverride> {
    const { data } = await apiClient.get<ApiResponse<SessionOverride>>(
      `/sessionoverrides/${id}`
    );
    if (!data.data) {
      throw new Error('Haftalık istisna bulunamadı');
    }
    return data.data;
  },

  /**
   * Yeni haftalık istisna oluştur
   */
  async create(dto: CreateSessionOverrideDto): Promise<SessionOverride> {
    const { data } = await apiClient.post<ApiResponse<SessionOverride>>(
      '/sessionoverrides',
      dto
    );
    if (!data.data) {
      throw new Error('Haftalık istisna oluşturulamadı');
    }
    return data.data;
  },

  /**
   * Haftalık istisnayı güncelle
   */
  async update(id: number, dto: UpdateSessionOverrideDto): Promise<SessionOverride> {
    const { data } = await apiClient.put<ApiResponse<SessionOverride>>(
      `/sessionoverrides/${id}`,
      dto
    );
    if (!data.data) {
      throw new Error('Haftalık istisna güncellenemedi');
    }
    return data.data;
  },

  /**
   * Haftalık istisnayı sil (soft delete)
   * Override silindikten sonra oturum template değerlerine geri döner
   */
  async delete(id: number): Promise<void> {
    await apiClient.delete<ApiResponse<void>>(`/sessionoverrides/${id}`);
  },
};

export default sessionOverridesApi;
