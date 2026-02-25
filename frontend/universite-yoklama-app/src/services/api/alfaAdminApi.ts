import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  UniversityAttendanceOverview,
  FacultyAttendanceSummary,
  FacultyCourseAttendance,
  UserRoleDistribution,
  SuperAdminListItem,
  FacultyAdmin,
  FacultyTeacher,
  SystemStatistics,
} from '@/types/admin.types';
import type {
  Faculty,
  FacultyDetail,
  CreateFacultyDto,
  UpdateFacultyDto,
} from '@/types/faculty.types';
import type { UserListItem, UserFilter } from '@/types/user.types';
import type { StudentAtRiskDetail } from '@/types/report.types';

// ═══════════════════════════════════════════════════════════════════════════════
// ALFAADMIN API - /api/alfaadmin endpoints (AlfaAdminOnly Policy)
// ═══════════════════════════════════════════════════════════════════════════════

export const alfaAdminApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // REPORTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Üniversite yoklama özeti
   * GET /api/alfaadmin/reports/overview
   */
  async getOverviewReport(): Promise<UniversityAttendanceOverview> {
    const { data } = await apiClient.get<ApiResponse<UniversityAttendanceOverview>>(
      '/alfaadmin/reports/overview'
    );
    return data.data!;
  },

  /**
   * Tüm fakülte yoklama özetleri
   * GET /api/alfaadmin/reports/faculties
   */
  async getFacultiesReport(): Promise<FacultyAttendanceSummary[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyAttendanceSummary[]>>(
      '/alfaadmin/reports/faculties'
    );
    return data.data || [];
  },

  /**
   * Fakülte detaylı rapor
   * GET /api/alfaadmin/reports/faculties/{facultyId}
   */
  async getFacultyDetailedReport(facultyId: number): Promise<FacultyAttendanceSummary> {
    const { data } = await apiClient.get<ApiResponse<FacultyAttendanceSummary>>(
      `/alfaadmin/reports/faculties/${facultyId}`
    );
    return data.data!;
  },

  /**
   * Üniversite geneli riskli öğrenciler
   * GET /api/alfaadmin/reports/students-at-risk
   */
  async getStudentsAtRisk(
    facultyId?: number,
    departmentId?: number
  ): Promise<StudentAtRiskDetail[]> {
    const params = new URLSearchParams();
    if (facultyId) params.append('facultyId', facultyId.toString());
    if (departmentId) params.append('departmentId', departmentId.toString());

    const url = params.toString()
      ? `/alfaadmin/reports/students-at-risk?${params.toString()}`
      : '/alfaadmin/reports/students-at-risk';

    const { data } = await apiClient.get<ApiResponse<StudentAtRiskDetail[]>>(url);
    return data.data || [];
  },

  /**
   * Tüm dersler yoklama
   * GET /api/alfaadmin/reports/courses
   */
  async getCoursesReport(
    facultyId?: number,
    departmentId?: number
  ): Promise<FacultyCourseAttendance[]> {
    const params = new URLSearchParams();
    if (facultyId) params.append('facultyId', facultyId.toString());
    if (departmentId) params.append('departmentId', departmentId.toString());

    const url = params.toString()
      ? `/alfaadmin/reports/courses?${params.toString()}`
      : '/alfaadmin/reports/courses';

    const { data } = await apiClient.get<ApiResponse<FacultyCourseAttendance[]>>(url);
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // STATISTICS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Sistem istatistikleri
   * GET /api/alfaadmin/statistics
   */
  async getStatistics(): Promise<SystemStatistics> {
    const { data } = await apiClient.get<ApiResponse<SystemStatistics>>(
      '/alfaadmin/statistics'
    );
    return data.data!;
  },

  /**
   * Kullanıcı rol dağılımı
   * GET /api/alfaadmin/users/role-distribution
   */
  async getRoleDistribution(): Promise<UserRoleDistribution> {
    const { data } = await apiClient.get<ApiResponse<UserRoleDistribution>>(
      '/alfaadmin/users/role-distribution'
    );
    return data.data!;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // USER MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Tüm SuperAdmin'ler
   * GET /api/alfaadmin/superadmins
   */
  async getSuperAdmins(): Promise<SuperAdminListItem[]> {
    const { data } = await apiClient.get<ApiResponse<SuperAdminListItem[]>>(
      '/alfaadmin/superadmins'
    );
    return data.data || [];
  },

  /**
   * Tüm Admin'ler
   * GET /api/alfaadmin/admins
   */
  async getAdmins(facultyId?: number): Promise<FacultyAdmin[]> {
    const url = facultyId
      ? `/alfaadmin/admins?facultyId=${facultyId}`
      : '/alfaadmin/admins';

    const { data } = await apiClient.get<ApiResponse<FacultyAdmin[]>>(url);
    return data.data || [];
  },

  /**
   * Tüm öğretmenler
   * GET /api/alfaadmin/teachers
   */
  async getTeachers(
    facultyId?: number,
    departmentId?: number
  ): Promise<FacultyTeacher[]> {
    const params = new URLSearchParams();
    if (facultyId) params.append('facultyId', facultyId.toString());
    if (departmentId) params.append('departmentId', departmentId.toString());

    const url = params.toString()
      ? `/alfaadmin/teachers?${params.toString()}`
      : '/alfaadmin/teachers';

    const { data } = await apiClient.get<ApiResponse<FacultyTeacher[]>>(url);
    return data.data || [];
  },

  /**
   * SuperAdmin'e yükseltilebilir Admin'ler
   * GET /api/alfaadmin/admins/promotable
   */
  async getPromotableAdmins(): Promise<FacultyAdmin[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyAdmin[]>>(
      '/alfaadmin/admins/promotable'
    );
    return data.data || [];
  },

  /**
   * Duruma göre kullanıcılar
   * GET /api/alfaadmin/users
   */
  async getUsers(filter?: UserFilter): Promise<UserListItem[]> {
    const params = new URLSearchParams();
    if (filter?.userType) params.append('userType', filter.userType);
    if (filter?.facultyId) params.append('facultyId', filter.facultyId.toString());
    if (filter?.departmentId) params.append('departmentId', filter.departmentId.toString());
    if (filter?.isActive !== undefined) params.append('isActive', filter.isActive.toString());

    const url = params.toString()
      ? `/alfaadmin/users?${params.toString()}`
      : '/alfaadmin/users';

    const { data } = await apiClient.get<ApiResponse<UserListItem[]>>(url);
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // FACULTY MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Tüm fakülteler
   * GET /api/alfaadmin/faculties
   */
  async getFaculties(): Promise<FacultyDetail[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyDetail[]>>(
      '/alfaadmin/faculties'
    );
    return data.data || [];
  },

  /**
   * Fakülte detayı
   * GET /api/alfaadmin/faculties/{facultyId}
   */
  async getFacultyById(facultyId: number): Promise<FacultyDetail> {
    const { data } = await apiClient.get<ApiResponse<FacultyDetail>>(
      `/alfaadmin/faculties/${facultyId}`
    );
    return data.data!;
  },

  /**
   * Fakülte oluştur
   * POST /api/alfaadmin/faculties
   */
  async createFaculty(dto: CreateFacultyDto): Promise<Faculty> {
    const { data } = await apiClient.post<ApiResponse<Faculty>>(
      '/alfaadmin/faculties',
      dto
    );
    return data.data!;
  },

  /**
   * Fakülte güncelle
   * PUT /api/alfaadmin/faculties/{facultyId}
   */
  async updateFaculty(facultyId: number, dto: UpdateFacultyDto): Promise<Faculty> {
    const { data } = await apiClient.put<ApiResponse<Faculty>>(
      `/alfaadmin/faculties/${facultyId}`,
      dto
    );
    return data.data!;
  },

  /**
   * Fakülte sil
   * DELETE /api/alfaadmin/faculties/{facultyId}
   */
  async deleteFaculty(facultyId: number): Promise<void> {
    await apiClient.delete(`/alfaadmin/faculties/${facultyId}`);
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // DEAN MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Fakülte dekanı ata
   * POST /api/alfaadmin/faculties/{facultyId}/assign-dean
   * Backend expects [FromBody] int adminId (raw integer)
   */
  async assignDean(facultyId: number, adminId: number): Promise<void> {
    await apiClient.post(`/alfaadmin/faculties/${facultyId}/assign-dean`, adminId);
  },

  /**
   * Fakülte dekanını kaldır
   * POST /api/alfaadmin/superadmins/{superAdminId}/remove-dean
   * Backend expects [FromBody] int targetDepartmentId (raw integer)
   */
  async removeDean(superAdminId: number, targetDepartmentId: number): Promise<void> {
    await apiClient.post(`/alfaadmin/superadmins/${superAdminId}/remove-dean`, targetDepartmentId);
  },

  /**
   * Dekanı farklı bir fakülteye ata
   * POST /api/alfaadmin/superadmins/{superAdminId}/reassign-faculty
   */
  async reassignDean(superAdminId: number, newFacultyId: number): Promise<void> {
    await apiClient.post(`/alfaadmin/superadmins/${superAdminId}/reassign-faculty`, newFacultyId);
  },

  /**
   * Dekan atamalarındaki veri tutarsızlıklarını düzelt
   * POST /api/alfaadmin/fix-dean-assignments
   */
  async fixDeanAssignments(): Promise<number> {
    const { data } = await apiClient.post<ApiResponse<number>>('/alfaadmin/fix-dean-assignments');
    return data.data ?? 0;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // TEACHER ↔ ADMIN MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Öğretmeni Danışman (Admin) yap
   * POST /api/alfaadmin/teachers/{teacherId}/promote-to-admin
   * Backend expects [FromBody] int departmentId (raw integer)
   */
  async promoteTeacherToAdmin(teacherId: number, departmentId: number): Promise<void> {
    await apiClient.post(`/alfaadmin/teachers/${teacherId}/promote-to-admin`, departmentId);
  },

  /**
   * Danışmanı (Admin) Öğretmene düşür
   * POST /api/alfaadmin/admins/{adminId}/demote-to-teacher
   */
  async demoteAdminToTeacher(adminId: number): Promise<void> {
    await apiClient.post(`/alfaadmin/admins/${adminId}/demote-to-teacher`);
  },
};

export default alfaAdminApi;
