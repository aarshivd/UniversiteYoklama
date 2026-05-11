import apiClient from './apiClient';
import type { ApiResponse, PaginatedResponse } from '@/types/api.types';
import type {
  Course,
  CreateCourseDto,
  UpdateCourseDto,
  BulkAssignStudentsDto,
  BulkAssignResult,
  CreateSingleSessionDto,
  UpdateSingleSessionDto,
  SingleSession,
  CopyCourseToSemesterRequest,
  CourseSemesterPresence,
} from '@/types/course.types';
import type { Student } from '@/types/user.types';


export const coursesApi = {

  
  async getAll(params?: { page?: number; pageSize?: number; search?: string; semesterId?: number }): Promise<PaginatedResponse<Course>> {
    const { data } = await apiClient.get<ApiResponse<PaginatedResponse<Course>>>('/courses', { params });
    return data.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 };
  },

  
  async getById(id: number): Promise<Course> {
    const { data } = await apiClient.get<ApiResponse<Course>>(`/courses/${id}`);
    return data.data!;
  },

  
  async getByTeacher(teacherId: number, semesterId?: number): Promise<Course[]> {
    const params = semesterId !== undefined ? { semesterId } : undefined;
    const { data } = await apiClient.get<ApiResponse<Course[]>>(`/courses/teacher/${teacherId}`, { params });
    return data.data || [];
  },

  
  async getByStudent(studentId: number, semesterId?: number): Promise<Course[]> {
    const params = semesterId !== undefined ? { semesterId } : undefined;
    const { data } = await apiClient.get<ApiResponse<Course[]>>(`/courses/student/${studentId}`, { params });
    return data.data || [];
  },

  
  async copyToSemester(courseId: number, body: CopyCourseToSemesterRequest): Promise<Course> {
    const { data } = await apiClient.post<ApiResponse<Course>>(
      `/courses/${courseId}/copy-to-semester`,
      body
    );
    return data.data!;
  },

  
  async getSemestersForCode(courseCode: string): Promise<CourseSemesterPresence[]> {
    const { data } = await apiClient.get<ApiResponse<CourseSemesterPresence[]>>(
      `/courses/by-code/${encodeURIComponent(courseCode)}/semesters`
    );
    return data.data || [];
  },

  
  async create(dto: CreateCourseDto): Promise<Course> {
    const { data } = await apiClient.post<ApiResponse<Course>>('/courses', dto);
    return data.data!;
  },

  
  async update(id: number, dto: UpdateCourseDto): Promise<Course> {
    const { data } = await apiClient.put<ApiResponse<Course>>(`/courses/${id}`, dto);
    return data.data!;
  },

  
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/courses/${id}`);
  },

  
  async unassignTeacher(courseId: number): Promise<void> {
    await apiClient.patch(`/courses/${courseId}/unassign-teacher`);
  },


  
  async getStudents(courseId: number): Promise<Student[]> {
    const { data } = await apiClient.get<ApiResponse<Student[]>>(
      `/courses/${courseId}/students`
    );
    return data.data || [];
  },

  
  async assignStudent(courseId: number, studentId: number): Promise<void> {
    await apiClient.post('/courses/assign-student', { courseId, studentId });
  },

  
  async removeStudent(courseId: number, studentId: number): Promise<void> {
    await apiClient.post('/courses/unassign-student', { courseId, studentId });
  },

  
  async bulkAssignStudents(dto: BulkAssignStudentsDto): Promise<BulkAssignResult> {
    const { data } = await apiClient.post<ApiResponse<BulkAssignResult>>(
      '/courses/bulk-assign-students',
      dto
    );
    return data.data!;
  },

  
  async importStudentsFromExcel(courseId: number, file: File): Promise<BulkAssignResult> {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await apiClient.post<ApiResponse<BulkAssignResult>>(
      `/courses/${courseId}/assign-from-excel`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return data.data!;
  },


  
  async createSingleSession(courseId: number, dto: CreateSingleSessionDto): Promise<SingleSession> {
    const { data } = await apiClient.post<ApiResponse<SingleSession>>(
      `/courses/${courseId}/single-session`,
      dto
    );
    return data.data!;
  },

  
  async updateSingleSession(id: number, dto: UpdateSingleSessionDto): Promise<SingleSession> {
    const { data } = await apiClient.put<ApiResponse<SingleSession>>(
      `/courses/single-sessions/${id}`,
      dto
    );
    return data.data!;
  },

  
  async deleteSingleSession(id: number): Promise<void> {
    await apiClient.delete(`/courses/single-sessions/${id}`);
  },

  
  async deleteSessionTemplate(templateId: number): Promise<void> {
    await apiClient.delete(`/courses/session-templates/${templateId}`);
  },
};

export default coursesApi;

