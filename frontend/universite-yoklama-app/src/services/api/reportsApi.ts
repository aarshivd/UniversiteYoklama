import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  StudentAttendanceReport,
  StudentCourseReport,
  StudentSessionDetail,
  StudentAtRiskDetail,
  CourseAttendanceReport,
  CourseRiskAnalysis,
  TeacherCourseOverview,
  TeacherSessionSummary,
  TeacherRiskSummary,
  AdminReport,
  AdminCourseOverview,
  DetailedSessionReport,
  ReportFilter,
} from '@/types/report.types';

// ═══════════════════════════════════════════════════════════════════════════════
// REPORTS API - /api/reports endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const reportsApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // STUDENT REPORTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Öğrenci ders raporu (Student/Admin)
   * GET /api/reports/student/{studentId}/course/{courseId}
   */
  async getStudentCourseReport(studentId: number, courseId: number): Promise<StudentCourseReport> {
    const { data } = await apiClient.get<ApiResponse<StudentCourseReport>>(
      `/reports/student/${studentId}/course/${courseId}`
    );
    return data.data!;
  },

  /**
   * Öğrenci tüm dersler raporu (Student/Admin)
   * GET /api/reports/student/{studentId}/all-courses
   */
  async getStudentAllCoursesReport(studentId: number): Promise<StudentAttendanceReport> {
    const { data } = await apiClient.get<ApiResponse<StudentAttendanceReport>>(
      `/reports/student/${studentId}/all-courses`
    );
    return data.data!;
  },

  /**
   * Öğrenci detaylı ders raporları (Student/Admin)
   * GET /api/reports/student/{studentId}/courses-detailed
   */
  async getStudentDetailedCourses(studentId: number): Promise<StudentCourseReport[]> {
    const { data } = await apiClient.get<ApiResponse<StudentCourseReport[]>>(
      `/reports/student/${studentId}/courses-detailed`
    );
    return data.data || [];
  },

  /**
   * Öğrenci ders oturumları (Student/Admin)
   * GET /api/reports/student/{studentId}/course/{courseId}/sessions
   */
  async getStudentCourseSessions(studentId: number, courseId: number): Promise<StudentSessionDetail[]> {
    const { data } = await apiClient.get<ApiResponse<StudentSessionDetail[]>>(
      `/reports/student/${studentId}/course/${courseId}/sessions`
    );
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // COURSE REPORTS (Teacher/Admin)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Ders raporu
   * GET /api/reports/course/{courseId}
   */
  async getCourseReport(courseId: number): Promise<CourseAttendanceReport> {
    const { data } = await apiClient.get<ApiResponse<CourseAttendanceReport>>(
      `/reports/course/${courseId}`
    );
    return data.data!;
  },

  /**
   * Ders risk analizi
   * GET /api/reports/course/{courseId}/risk-analysis
   */
  async getCourseRiskAnalysis(courseId: number): Promise<CourseRiskAnalysis> {
    const { data } = await apiClient.get<ApiResponse<CourseRiskAnalysis>>(
      `/reports/course/${courseId}/risk-analysis`
    );
    return data.data!;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // TEACHER REPORTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Öğretmen tüm dersler raporu (Teacher/Admin)
   * GET /api/reports/teacher/{teacherId}/all-courses
   */
  async getTeacherAllCoursesReport(teacherId: number): Promise<TeacherCourseOverview> {
    const { data } = await apiClient.get<ApiResponse<TeacherCourseOverview>>(
      `/reports/teacher/${teacherId}/all-courses`
    );
    return data.data!;
  },

  /**
   * Öğretmen detaylı dersler (Teacher/Admin)
   * GET /api/reports/teacher/{teacherId}/detailed-courses
   */
  async getTeacherDetailedCourses(teacherId: number): Promise<CourseAttendanceReport[]> {
    const { data } = await apiClient.get<ApiResponse<CourseAttendanceReport[]>>(
      `/reports/teacher/${teacherId}/detailed-courses`
    );
    return data.data || [];
  },

  /**
   * Öğretmen risk özeti (Teacher/Admin)
   * GET /api/reports/teacher/{teacherId}/risk-summary
   */
  async getTeacherRiskSummary(teacherId: number): Promise<TeacherRiskSummary> {
    const { data } = await apiClient.get<ApiResponse<TeacherRiskSummary>>(
      `/reports/teacher/${teacherId}/risk-summary`
    );
    return data.data!;
  },

  /**
   * Öğretmen ders özeti (Teacher/Admin)
   * GET /api/reports/teacher/{teacherId}/courses-overview
   */
  async getTeacherCoursesOverview(teacherId: number): Promise<TeacherCourseOverview> {
    const { data } = await apiClient.get<ApiResponse<TeacherCourseOverview>>(
      `/reports/teacher/${teacherId}/courses-overview`
    );
    return data.data!;
  },

  /**
   * Öğretmen ders oturumları (Teacher/Admin)
   * GET /api/reports/teacher/{teacherId}/course/{courseId}/sessions
   */
  async getTeacherCourseSessions(teacherId: number, courseId: number): Promise<TeacherSessionSummary[]> {
    const { data } = await apiClient.get<ApiResponse<TeacherSessionSummary[]>>(
      `/reports/teacher/${teacherId}/course/${courseId}/sessions`
    );
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // SESSION REPORTS (Teacher/Admin)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Oturum raporu
   * GET /api/reports/session/{sessionId}
   */
  async getSessionReport(sessionId: number): Promise<DetailedSessionReport> {
    const { data } = await apiClient.get<ApiResponse<DetailedSessionReport>>(
      `/reports/session/${sessionId}`
    );
    return data.data!;
  },

  /**
   * Detaylı oturum raporu
   * GET /api/reports/session/{sessionId}/detailed
   */
  async getDetailedSessionReport(sessionId: number): Promise<DetailedSessionReport> {
    const { data } = await apiClient.get<ApiResponse<DetailedSessionReport>>(
      `/reports/session/${sessionId}/detailed`
    );
    return data.data!;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // ADMIN REPORTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Admin genel rapor (Admin)
   * GET /api/reports/Admin/general-report
   * @param startDate - Optional start date filter (ISO string)
   * @param endDate - Optional end date filter (ISO string)
   */
  async getAdminGeneralReport(startDate?: string, endDate?: string): Promise<AdminReport> {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const queryString = params.toString();
    const url = queryString
      ? '/reports/Admin/general-report?' + queryString
      : '/reports/Admin/general-report';
    const { data } = await apiClient.get<ApiResponse<AdminReport>>(url);
    return data.data!;
  },

  /**
   * Admin dashboard raporu (Admin)
   * GET /api/reports/Admin/dashboard
   */
  async getAdminDashboardReport(): Promise<AdminReport> {
    const { data } = await apiClient.get<ApiResponse<AdminReport>>(
      '/reports/Admin/dashboard'
    );
    return data.data!;
  },

  /**
   * Admin detaylı dersler (Admin)
   * GET /api/reports/Admin/detailed-courses
   */
  async getAdminDetailedCourses(): Promise<AdminCourseOverview[]> {
    const { data } = await apiClient.get<ApiResponse<AdminCourseOverview[]>>(
      '/reports/Admin/detailed-courses'
    );
    return data.data || [];
  },

  /**
   * Riskli öğrenciler (Admin)
   * GET /api/reports/Admin/students-at-risk
   */
  async getStudentsAtRisk(): Promise<StudentAtRiskDetail[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAtRiskDetail[]>>(
      '/reports/Admin/students-at-risk'
    );
    return data.data || [];
  },

  /**
   * Admin risk özeti (Admin)
   * GET /api/reports/Admin/risk-summary
   */
  async getAdminRiskSummary(): Promise<TeacherRiskSummary> {
    const { data } = await apiClient.get<ApiResponse<TeacherRiskSummary>>(
      '/reports/Admin/risk-summary'
    );
    return data.data!;
  },

  /**
   * Admin ders özeti (Admin)
   * GET /api/reports/Admin/courses-overview
   */
  async getAdminCoursesOverview(): Promise<AdminCourseOverview[]> {
    const { data } = await apiClient.get<ApiResponse<AdminCourseOverview[]>>(
      '/reports/Admin/courses-overview'
    );
    return data.data || [];
  },

  /**
   * Admin ders oturumları (Admin)
   * GET /api/reports/Admin/course/{courseId}/sessions
   */
  async getAdminCourseSessions(courseId: number): Promise<TeacherSessionSummary[]> {
    const { data } = await apiClient.get<ApiResponse<TeacherSessionSummary[]>>(
      `/reports/Admin/course/${courseId}/sessions`
    );
    return data.data || [];
  },

  /**
   * Admin oturum yoklama detayları (Admin/Teacher)
   * GET /api/reports/Admin/session/{sessionId}/attendance-details
   */
  async getAdminSessionAttendanceDetails(sessionId: number): Promise<DetailedSessionReport> {
    const { data } = await apiClient.get<ApiResponse<DetailedSessionReport>>(
      `/reports/Admin/session/${sessionId}/attendance-details`
    );
    return data.data!;
  },
};

export default reportsApi;
