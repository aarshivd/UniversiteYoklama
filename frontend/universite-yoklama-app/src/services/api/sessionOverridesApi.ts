import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';


export interface SessionOverride {
  id: number;
  sessionTemplateId: number;
  overrideDate: string;
  overrideStartTime?: string;
  overrideEndTime?: string;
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
  overrideDate: string;
  overrideStartTime?: string;
  overrideEndTime?: string;
  overrideClassroomId?: number;
  overrideTeacherId?: number;
  notes?: string;
  isCancelled?: boolean;
}

export interface UpdateSessionOverrideDto {
  overrideStartTime?: string;
  overrideEndTime?: string;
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


export const sessionOverridesApi = {
  
  async getAll(params?: GetOverridesParams): Promise<SessionOverrideListItem[]> {
    const { data } = await apiClient.get<ApiResponse<SessionOverrideListItem[]>>(
      '/sessionoverrides',
      { params }
    );
    return data.data || [];
  },

  
  async getById(id: number): Promise<SessionOverride> {
    const { data } = await apiClient.get<ApiResponse<SessionOverride>>(
      `/sessionoverrides/${id}`
    );
    if (!data.data) {
      throw new Error((data as { messageKey?: string }).messageKey ?? 'sessionOverride.errors.notFound');
    }
    return data.data;
  },


  async create(dto: CreateSessionOverrideDto): Promise<SessionOverride> {
    const { data } = await apiClient.post<ApiResponse<SessionOverride>>(
      '/sessionoverrides',
      dto
    );
    if (!data.data) {
      throw new Error((data as { messageKey?: string }).messageKey ?? 'sessionOverride.errors.createFailed');
    }
    return data.data;
  },


  async update(id: number, dto: UpdateSessionOverrideDto): Promise<SessionOverride> {
    const { data } = await apiClient.put<ApiResponse<SessionOverride>>(
      `/sessionoverrides/${id}`,
      dto
    );
    if (!data.data) {
      throw new Error((data as { messageKey?: string }).messageKey ?? 'sessionOverride.errors.updateFailed');
    }
    return data.data;
  },

  
  async delete(id: number): Promise<void> {
    await apiClient.delete<ApiResponse<void>>(`/sessionoverrides/${id}`);
  },
};

export default sessionOverridesApi;

