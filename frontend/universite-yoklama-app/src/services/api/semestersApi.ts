import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  Semester,
  CreateSemesterDto,
  UpdateSemesterDto,
  AssignCoursesToSemesterDto,
  SemesterCourse,
  SemesterAssignmentResult,
} from '@/types/semester.types';
import type { SemesterCourseTemplates } from '@/pages/admin/SchedulePlanner/types';

// ═══════════════════════════════════════════════════════════════════════════════
// SEMESTERS API - /api/semesters endpoints
// Dönem yönetimi için API fonksiyonları
// ═══════════════════════════════════════════════════════════════════════════════

export const semestersApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // SEMESTER CRUD
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Tüm dönemleri getir
   * GET /api/semesters
   */
  async getAll(): Promise<Semester[]> {
    const { data } = await apiClient.get<ApiResponse<Semester[]>>('/semesters');
    return data.data || [];
  },

  /**
   * Aktif dönemi getir
   * GET /api/semesters/current
   */
  async getCurrent(): Promise<Semester | null> {
    try {
      const { data } = await apiClient.get<ApiResponse<Semester>>('/semesters/current');
      return data.data || null;
    } catch {
      return null;
    }
  },

  /**
   * Dönem detayı getir
   * GET /api/semesters/{id}
   */
  async getById(id: number): Promise<Semester> {
    const { data } = await apiClient.get<ApiResponse<Semester>>(`/semesters/${id}`);
    return data.data!;
  },

  /**
   * Yeni dönem oluştur (Admin)
   * POST /api/semesters
   */
  async create(dto: CreateSemesterDto): Promise<Semester> {
    // Tarihleri ISO formatına dönüştür (backend DateTime bekliyor)
    const payload = {
      ...dto,
      startDate: dto.startDate,
      endDate: dto.endDate,
    };
    const { data } = await apiClient.post<ApiResponse<Semester>>('/semesters', payload);
    return data.data!;
  },

  /**
   * Dönem güncelle (Admin)
   * PUT /api/semesters/{id}
   */
  async update(id: number, dto: UpdateSemesterDto): Promise<Semester> {
    // Tarihleri ISO formatına dönüştür (backend DateTime bekliyor)
    const payload = {
      ...dto,
      startDate: dto.startDate,
      endDate: dto.endDate,
    };
    const { data } = await apiClient.put<ApiResponse<Semester>>(`/semesters/${id}`, payload);
    return data.data!;
  },

  /**
   * Dönem sil (soft delete) (Admin)
   * DELETE /api/semesters/{id}
   */
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/semesters/${id}`);
  },

  /**
   * Aktif dönem yap (Admin)
   * POST /api/semesters/{id}/set-current
   */
  async setCurrent(id: number): Promise<Semester> {
    const { data } = await apiClient.post<ApiResponse<Semester>>(`/semesters/${id}/set-current`);
    return data.data!;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // COURSE ASSIGNMENT
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Dönemdeki dersleri getir
   * GET /api/semesters/{id}/courses
   */
  async getCourses(semesterId: number): Promise<SemesterCourse[]> {
    const { data } = await apiClient.get<ApiResponse<SemesterCourse[]>>(
      `/semesters/${semesterId}/courses`
    );
    return data.data || [];
  },

  /**
   * Dersleri döneme ata (Admin)
   * POST /api/semesters/assign-courses
   */
  async assignCourses(dto: AssignCoursesToSemesterDto): Promise<SemesterAssignmentResult> {
    const { data } = await apiClient.post<ApiResponse<SemesterAssignmentResult>>(
      '/semesters/assign-courses',
      dto
    );
    return data.data!;
  },

  /**
   * Dersi dönemden çıkar (Admin)
   * DELETE /api/semesters/{semesterId}/courses/{courseId}
   */
  async removeCourse(semesterId: number, courseId: number): Promise<void> {
    await apiClient.delete(`/semesters/${semesterId}/courses/${courseId}`);
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // COURSE TEMPLATES (Program Planlama)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Dönemdeki derslerin şablon bilgilerini getir (oturum şablonları dahil)
   * GET /api/semesters/{id}/course-templates
   */
  async getCourseTemplates(semesterId: number): Promise<SemesterCourseTemplates> {
    const { data } = await apiClient.get<ApiResponse<SemesterCourseTemplates>>(
      `/semesters/${semesterId}/course-templates`
    );
    return data.data!;
  },
};

export default semestersApi;
