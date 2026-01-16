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
   */
  async getAdminDashboard(): Promise<AdminDepartmentDashboard> {
    const { data } = await apiClient.get<ApiResponse<AdminDepartmentDashboard>>(
      '/dashboard/admin'
    );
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
   */
  async getTeacherDashboard(teacherId: number): Promise<TeacherDashboard> {
    const { data } = await apiClient.get<ApiResponse<TeacherDashboard>>(
      `/dashboard/teacher/${teacherId}`
    );
    return data.data!;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // STUDENT DASHBOARD
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Student Dashboard
   * GET /api/dashboard/student/{studentId}
   */
  async getStudentDashboard(studentId: number): Promise<StudentDashboard> {
    const { data } = await apiClient.get<ApiResponse<StudentDashboard>>(
      `/dashboard/student/${studentId}`
    );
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
