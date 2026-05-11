import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type { TeacherDashboard } from '@/types/teacher.types';

export const teacherDashboardApi = {
  async getTeacherDashboard(
    teacherId: number,
    semesterId?: number | null,
  ): Promise<TeacherDashboard> {
    const params = new URLSearchParams();
    if (semesterId) params.append('semesterId', String(semesterId));
    const query = params.toString();
    const url = query
      ? `/dashboard/teacher/${teacherId}?${query}`
      : `/dashboard/teacher/${teacherId}`;
    const { data } = await apiClient.get<ApiResponse<TeacherDashboard>>(url);
    return data.data!;
  },
};

export default teacherDashboardApi;
