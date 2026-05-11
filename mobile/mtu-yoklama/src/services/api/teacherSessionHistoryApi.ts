import apiClient from './apiClient';
import type { ApiResponse, PaginatedResponse } from '@/types/api.types';
import type {
  TeacherSessionHistoryItem,
  SessionDetail,
  SessionHistoryFilters,
} from '@/types/teacher.types';

export const teacherSessionHistoryApi = {
  async getTeacherSessions(
    teacherId: number,
    filters: SessionHistoryFilters = {},
    page = 1,
    pageSize = 20,
  ): Promise<PaginatedResponse<TeacherSessionHistoryItem>> {
    const qs = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (filters.courseId) qs.append('courseId', String(filters.courseId));
    if (filters.startDate) qs.append('startDate', filters.startDate);
    if (filters.endDate) qs.append('endDate', filters.endDate);
    if (filters.status && filters.status !== 'all') qs.append('status', filters.status);
    const { data } = await apiClient.get<
      ApiResponse<PaginatedResponse<TeacherSessionHistoryItem>>
    >(`/attendance/teacher/${teacherId}/sessions?${qs.toString()}`);
    return (
      data.data ?? {
        items: [],
        totalCount: 0,
        page,
        pageSize,
        totalPages: 0,
      }
    );
  },

  async getSessionDetail(sessionId: number): Promise<SessionDetail> {
    const { data } = await apiClient.get<ApiResponse<SessionDetail>>(
      `/attendance/session/${sessionId}/detail`,
    );
    return data.data!;
  },
};

export default teacherSessionHistoryApi;
