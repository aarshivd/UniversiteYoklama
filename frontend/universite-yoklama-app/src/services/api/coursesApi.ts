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
} from '@/types/course.types';
import type { Student } from '@/types/user.types';

// ═══════════════════════════════════════════════════════════════════════════════
// COURSES API - /api/courses endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const coursesApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // COURSE CRUD
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Tüm dersleri getir — sayfalı (rol bazlı filtreleme backend'de)
   * GET /api/courses?page=1&pageSize=20&search=...
   */
  async getAll(params?: { page?: number; pageSize?: number; search?: string }): Promise<PaginatedResponse<Course>> {
    const { data } = await apiClient.get<ApiResponse<PaginatedResponse<Course>>>('/courses', { params });
    return data.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 };
  },

  /**
   * Ders detayı getir
   * GET /api/courses/{id}
   */
  async getById(id: number): Promise<Course> {
    const { data } = await apiClient.get<ApiResponse<Course>>(`/courses/${id}`);
    return data.data!;
  },

  /**
   * Öğretmenin derslerini getir
   * GET /api/courses/teacher/{teacherId}
   */
  async getByTeacher(teacherId: number): Promise<Course[]> {
    const { data } = await apiClient.get<ApiResponse<Course[]>>(`/courses/teacher/${teacherId}`);
    return data.data || [];
  },

  /**
   * Öğrencinin kayıtlı derslerini getir
   * GET /api/courses/student/{studentId}
   */
  async getByStudent(studentId: number): Promise<Course[]> {
    const { data } = await apiClient.get<ApiResponse<Course[]>>(`/courses/student/${studentId}`);
    return data.data || [];
  },

  /**
   * Yeni ders oluştur (Admin)
   * POST /api/courses
   */
  async create(dto: CreateCourseDto): Promise<Course> {
    const { data } = await apiClient.post<ApiResponse<Course>>('/courses', dto);
    return data.data!;
  },

  /**
   * Ders güncelle (Admin)
   * PUT /api/courses/{id}
   */
  async update(id: number, dto: UpdateCourseDto): Promise<Course> {
    const { data } = await apiClient.put<ApiResponse<Course>>(`/courses/${id}`, dto);
    return data.data!;
  },

  /**
   * Ders sil (soft delete) (Admin)
   * DELETE /api/courses/{id}
   */
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/courses/${id}`);
  },

  /**
   * Dersten öğretmeni çıkar (Admin)
   * PATCH /api/courses/{courseId}/unassign-teacher
   */
  async unassignTeacher(courseId: number): Promise<void> {
    await apiClient.patch(`/courses/${courseId}/unassign-teacher`);
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // STUDENT MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Derse kayıtlı öğrencileri getir (Admin/Teacher)
   * GET /api/courses/{courseId}/students
   */
  async getStudents(courseId: number): Promise<Student[]> {
    const { data } = await apiClient.get<ApiResponse<Student[]>>(
      `/courses/${courseId}/students`
    );
    return data.data || [];
  },

  /**
   * Öğrenciyi derse kaydet (Admin)
   * POST /api/courses/assign-student
   */
  async assignStudent(courseId: number, studentId: number): Promise<void> {
    await apiClient.post('/courses/assign-student', { courseId, studentId });
  },

  /**
   * Öğrenciyi dersten çıkar (Admin)
   * POST /api/courses/unassign-student
   */
  async removeStudent(courseId: number, studentId: number): Promise<void> {
    await apiClient.post('/courses/unassign-student', { courseId, studentId });
  },

  /**
   * Toplu öğrenci kaydet (Admin)
   * POST /api/courses/bulk-assign-students
   */
  async bulkAssignStudents(dto: BulkAssignStudentsDto): Promise<BulkAssignResult> {
    const { data } = await apiClient.post<ApiResponse<BulkAssignResult>>(
      '/courses/bulk-assign-students',
      dto
    );
    return data.data!;
  },

  /**
   * Excel'den öğrenci import et (Admin)
   * POST /api/courses/{id}/assign-from-excel
   */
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

  // ─────────────────────────────────────────────────────────────────────────────
  // SESSION MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Tek seferlik oturum oluştur (Admin)
   * POST /api/courses/{id}/single-session
   */
  async createSingleSession(courseId: number, dto: CreateSingleSessionDto): Promise<SingleSession> {
    const { data } = await apiClient.post<ApiResponse<SingleSession>>(
      `/courses/${courseId}/single-session`,
      dto
    );
    return data.data!;
  },

  /**
   * Tek seferlik oturum güncelle (Admin)
   * PUT /api/courses/single-sessions/{id}
   */
  async updateSingleSession(id: number, dto: UpdateSingleSessionDto): Promise<SingleSession> {
    const { data } = await apiClient.put<ApiResponse<SingleSession>>(
      `/courses/single-sessions/${id}`,
      dto
    );
    return data.data!;
  },

  /**
   * Tek seferlik oturum sil (Admin)
   * DELETE /api/courses/single-sessions/{id}
   */
  async deleteSingleSession(id: number): Promise<void> {
    await apiClient.delete(`/courses/single-sessions/${id}`);
  },

  /**
   * Oturum şablonu sil (Admin)
   * DELETE /api/courses/session-templates/{id}
   */
  async deleteSessionTemplate(templateId: number): Promise<void> {
    await apiClient.delete(`/courses/session-templates/${templateId}`);
  },
};

export default coursesApi;
