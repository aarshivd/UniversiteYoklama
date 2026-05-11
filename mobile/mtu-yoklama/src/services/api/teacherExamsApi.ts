import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  ExamSessionSummary,
  CourseExamStatus,
  ExamType,
} from '@/types/teacher.types';

export const teacherExamsApi = {
  async getExams(semesterId: number, examType?: ExamType): Promise<ExamSessionSummary[]> {
    const qs = new URLSearchParams({ semesterId: String(semesterId) });
    if (examType) qs.append('examType', examType);
    const { data } = await apiClient.get<ApiResponse<ExamSessionSummary[]>>(
      `/exams?${qs.toString()}`,
    );
    return data.data ?? [];
  },

  async getExamDetail(id: number): Promise<ExamSessionSummary> {
    const { data } = await apiClient.get<ApiResponse<ExamSessionSummary>>(`/exams/${id}`);
    return data.data!;
  },

  async getCourseExamStatuses(semesterId: number): Promise<CourseExamStatus[]> {
    const { data } = await apiClient.get<ApiResponse<CourseExamStatus[]>>(
      `/exams/semester/${semesterId}/courses`,
    );
    return data.data ?? [];
  },
};

export default teacherExamsApi;
