import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  FacultyAttendanceOverview,
  DepartmentAttendanceSummary,
  FacultyCourseAttendance,
  FacultyTeacher,
} from '@/types/admin.types';
import type {
  Department,
  DepartmentDetail,
  CreateDepartmentDto,
  UpdateDepartmentDto,
} from '@/types/faculty.types';
import type { UserListItem, UserFilter } from '@/types/user.types';
import type { StudentAtRiskDetail, FacultyCompleteReport } from '@/types/report.types';

// ═══════════════════════════════════════════════════════════════════════════════
// SUPERADMIN API - /api/superadmin endpoints (SuperAdminOnly Policy)
// ═══════════════════════════════════════════════════════════════════════════════

export const superAdminApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // DEPARTMENT MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Bölüm oluştur
   * POST /api/superadmin/departments
   */
  async createDepartment(dto: CreateDepartmentDto): Promise<Department> {
    const { data } = await apiClient.post<ApiResponse<Department>>(
      '/superadmin/departments',
      dto
    );
    return data.data!;
  },

  /**
   * Fakülte bölümlerini getir
   * GET /api/superadmin/departments
   */
  async getDepartments(): Promise<DepartmentDetail[]> {
    const { data } = await apiClient.get<ApiResponse<DepartmentDetail[]>>(
      '/superadmin/departments'
    );
    return data.data || [];
  },

  /**
   * Bölüm detayı getir
   * GET /api/superadmin/departments/{departmentId}
   */
  async getDepartmentById(departmentId: number): Promise<DepartmentDetail> {
    const { data } = await apiClient.get<ApiResponse<DepartmentDetail>>(
      `/superadmin/departments/${departmentId}`
    );
    return data.data!;
  },

  /**
   * Bölüm güncelle
   * PUT /api/superadmin/departments/{departmentId}
   */
  async updateDepartment(departmentId: number, dto: UpdateDepartmentDto): Promise<Department> {
    const { data } = await apiClient.put<ApiResponse<Department>>(
      `/superadmin/departments/${departmentId}`,
      dto
    );
    return data.data!;
  },

  /**
   * Bölüm sil
   * DELETE /api/superadmin/departments/{departmentId}
   */
  async deleteDepartment(departmentId: number): Promise<void> {
    await apiClient.delete(`/superadmin/departments/${departmentId}`);
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // REPORTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Fakülte yoklama özeti
   * GET /api/superadmin/reports/overview
   */
  async getOverviewReport(): Promise<FacultyAttendanceOverview> {
    const { data } = await apiClient.get<ApiResponse<FacultyAttendanceOverview>>(
      '/superadmin/reports/overview'
    );
    return data.data!;
  },

  /**
   * Fakülte dersleri yoklama
   * GET /api/superadmin/reports/courses
   */
  async getCoursesReport(): Promise<FacultyCourseAttendance[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyCourseAttendance[]>>(
      '/superadmin/reports/courses'
    );
    return data.data || [];
  },

  /**
   * Bölüm yoklama özeti
   * GET /api/superadmin/reports/departments/{departmentId}
   */
  async getDepartmentReport(departmentId: number): Promise<DepartmentAttendanceSummary> {
    const { data } = await apiClient.get<ApiResponse<DepartmentAttendanceSummary>>(
      `/superadmin/reports/departments/${departmentId}`
    );
    return data.data!;
  },

  /**
   * Fakülte tam kapsamlı rapor (PDF/Excel export için)
   * GET /api/superadmin/reports/complete
   */
  async getCompleteReport(): Promise<FacultyCompleteReport> {
    const { data } = await apiClient.get<ApiResponse<FacultyCompleteReport>>(
      '/superadmin/reports/complete'
    );
    return data.data!;
  },

  /**
   * Fakültedeki riskli öğrenciler
   * GET /api/superadmin/reports/students-at-risk
   */
  async getStudentsAtRisk(): Promise<StudentAtRiskDetail[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAtRiskDetail[]>>(
      '/superadmin/reports/students-at-risk'
    );
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // USER MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Fakülte kullanıcıları
   * GET /api/superadmin/users
   */
  async getUsers(filter?: UserFilter): Promise<UserListItem[]> {
    const params = new URLSearchParams();
    if (filter?.userType) params.append('userType', filter.userType);
    if (filter?.departmentId) params.append('departmentId', filter.departmentId.toString());
    if (filter?.isActive !== undefined) params.append('isActive', filter.isActive.toString());

    const url = params.toString()
      ? `/superadmin/users?${params.toString()}`
      : '/superadmin/users';

    const { data } = await apiClient.get<ApiResponse<UserListItem[]>>(url);
    return data.data || [];
  },

  /**
   * Yükseltilebilir öğretmenler
   * GET /api/superadmin/teachers/promotable
   */
  async getPromotableTeachers(): Promise<FacultyTeacher[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyTeacher[]>>(
      '/superadmin/teachers/promotable'
    );
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // ADVISOR MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Bölüm danışmanı ata
   * POST /api/superadmin/departments/{departmentId}/assign-advisor
   */
  async assignDepartmentAdvisor(departmentId: number, adminId: number): Promise<void> {
    await apiClient.post(`/superadmin/departments/${departmentId}/assign-advisor`, { adminId });
  },

  /**
   * Bölüm danışmanını kaldır
   * POST /api/superadmin/admins/{adminId}/remove-advisor
   */
  async removeAdvisor(adminId: number): Promise<void> {
    await apiClient.post(`/superadmin/admins/${adminId}/remove-advisor`);
  },
};

export default superAdminApi;
