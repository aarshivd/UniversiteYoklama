import apiClient from './apiClient';
import type { ApiResponse, DateRangeFilter } from '@/types/api.types';
import type {
  AdminDepartmentDashboard,
  TeacherDashboard,
  StudentDashboard,
  TodaySession,
  DepartmentStats,
  AttendanceStats,
  ActivityLog,
} from '@/types/dashboard.types';

// ═══════════════════════════════════════════════════════════════════════════════
// DASHBOARD API - /api/dashboard endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const dashboardApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // ADMIN DASHBOARD
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Admin (Bölüm Danışmanı) Dashboard
   * GET /api/dashboard/admin
   * @param semesterId - Dönem ID (opsiyonel, null ise aktif dönem kullanılır)
   */
  async getAdminDashboard(semesterId?: number | null): Promise<AdminDepartmentDashboard> {
    const params = new URLSearchParams();
    if (semesterId) params.append('semesterId', semesterId.toString());

    const url = params.toString()
      ? `/dashboard/admin?${params.toString()}`
      : '/dashboard/admin';

    const { data } = await apiClient.get<ApiResponse<AdminDepartmentDashboard>>(url);
    return data.data!;
  },

  /**
   * Admin bugünkü oturumlar
   * GET /api/dashboard/admin/today-sessions
   */
  async getAdminTodaySessions(): Promise<TodaySession[]> {
    const { data } = await apiClient.get<ApiResponse<TodaySession[]>>(
      '/dashboard/admin/today-sessions'
    );
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // TEACHER DASHBOARD
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Teacher Dashboard
   * GET /api/dashboard/teacher/{teacherId}
   * @param teacherId - Öğretmen ID
   * @param semesterId - Dönem ID (opsiyonel, null ise aktif dönem kullanılır)
   */
  async getTeacherDashboard(teacherId: number, semesterId?: number | null): Promise<TeacherDashboard> {
    const params = new URLSearchParams();
    if (semesterId) params.append('semesterId', semesterId.toString());

    const url = params.toString()
      ? `/dashboard/teacher/${teacherId}?${params.toString()}`
      : `/dashboard/teacher/${teacherId}`;

    const { data } = await apiClient.get<ApiResponse<TeacherDashboard>>(url);
    return data.data!;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // STUDENT DASHBOARD
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Student Dashboard
   * GET /api/dashboard/student/{studentId}
   * @param studentId - Öğrenci ID
   * @param semesterId - Dönem ID (opsiyonel, null ise aktif dönem kullanılır)
   */
  async getStudentDashboard(studentId: number, semesterId?: number | null): Promise<StudentDashboard> {
    const params = new URLSearchParams();
    if (semesterId) params.append('semesterId', semesterId.toString());

    const url = params.toString()
      ? `/dashboard/student/${studentId}?${params.toString()}`
      : `/dashboard/student/${studentId}`;

    const { data } = await apiClient.get<ApiResponse<StudentDashboard>>(url);
    return data.data!;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // SHARED ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Bölüm istatistikleri
   * GET /api/dashboard/department-stats/{departmentId?}
   */
  async getDepartmentStats(departmentId?: number): Promise<DepartmentStats> {
    const url = departmentId
      ? `/dashboard/department-stats/${departmentId}`
      : '/dashboard/department-stats';
    const { data } = await apiClient.get<ApiResponse<DepartmentStats>>(url);
    return data.data!;
  },

  /**
   * Devam istatistikleri
   * GET /api/dashboard/attendance-stats
   */
  async getAttendanceStats(
    filter?: DateRangeFilter & { departmentId?: number }
  ): Promise<AttendanceStats> {
    const params = new URLSearchParams();
    if (filter?.startDate) params.append('startDate', filter.startDate);
    if (filter?.endDate) params.append('endDate', filter.endDate);
    if (filter?.departmentId) params.append('departmentId', filter.departmentId.toString());

    const url = params.toString()
      ? `/dashboard/attendance-stats?${params.toString()}`
      : '/dashboard/attendance-stats';

    const { data } = await apiClient.get<ApiResponse<AttendanceStats>>(url);
    return data.data!;
  },

  /**
   * Son aktiviteler
   * GET /api/dashboard/recent-activities
   */
  async getRecentActivities(limit: number = 10): Promise<ActivityLog[]> {
    const { data } = await apiClient.get<ApiResponse<ActivityLog[]>>(
      `/dashboard/recent-activities?limit=${limit}`
    );
    return data.data || [];
  },
};

export default dashboardApi;
