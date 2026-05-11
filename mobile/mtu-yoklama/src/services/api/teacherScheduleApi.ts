import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type { WeeklySchedule, ExpandedSession } from '@/types/teacher.types';

interface ExpandedScheduleParams {
  startDate?: string;
  endDate?: string;
  courseId?: number;
}

export const teacherScheduleApi = {
  async getWeeklySchedule(): Promise<WeeklySchedule> {
    const { data } = await apiClient.get<ApiResponse<WeeklySchedule>>('/schedule/weekly');
    return data.data!;
  },

  async getExpandedSchedule(params: ExpandedScheduleParams = {}): Promise<ExpandedSession[]> {
    const qs = new URLSearchParams();
    if (params.startDate) qs.append('startDate', params.startDate);
    if (params.endDate) qs.append('endDate', params.endDate);
    if (params.courseId) qs.append('courseId', String(params.courseId));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const { data } = await apiClient.get<ApiResponse<ExpandedSession[]>>(
      `/schedule/expanded${suffix}`,
    );
    return data.data ?? [];
  },

  async getTeacherSessions(
    teacherId: number,
    startDate?: string,
    endDate?: string,
  ): Promise<ExpandedSession[]> {
    const qs = new URLSearchParams();
    if (startDate) qs.append('startDate', startDate);
    if (endDate) qs.append('endDate', endDate);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const { data } = await apiClient.get<ApiResponse<ExpandedSession[]>>(
      `/schedule/teacher/${teacherId}/sessions${suffix}`,
    );
    return data.data ?? [];
  },
};

export default teacherScheduleApi;
