import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type { TeacherCourseSummary, CourseStudent } from '@/types/teacher.types';

export const teacherCoursesApi = {
  async getByTeacher(teacherId: number): Promise<TeacherCourseSummary[]> {
    const { data } = await apiClient.get<ApiResponse<TeacherCourseSummary[]>>(
      `/courses/teacher/${teacherId}`,
    );
    return data.data ?? [];
  },

  async getCourseDetail(courseId: number): Promise<TeacherCourseSummary> {
    const { data } = await apiClient.get<ApiResponse<TeacherCourseSummary>>(
      `/courses/${courseId}`,
    );
    return data.data!;
  },

  async getCourseStudents(courseId: number): Promise<CourseStudent[]> {
    // Enriched endpoint — includes attendanceRate, status, theoreticalAbsences, etc.
    const { data } = await apiClient.get<ApiResponse<CourseStudent[]>>(
      `/courses/${courseId}/students/with-stats`,
    );
    return data.data ?? [];
  },
};

export default teacherCoursesApi;
