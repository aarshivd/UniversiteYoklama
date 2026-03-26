import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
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
  CourseSessionSummary,
  SessionAttendanceReport,
  DetailedSessionReport,
  ReportFilter,
  ExamAttendanceReport,
} from '@/types/report.types';

// ═══════════════════════════════════════════════════════════════════════════════
// REPORTS API - /api/reports endpoints
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * ReportFilter'dan query string oluşturur
 */
function buildFilterQueryString(filter?: ReportFilter): string {
  if (!filter) return '';

  const params = new URLSearchParams();

  if (filter.startDate) params.append('startDate', filter.startDate);
  if (filter.endDate) params.append('endDate', filter.endDate);
  if (filter.courseId) params.append('courseId', filter.courseId.toString());
  if (filter.teacherId) params.append('teacherId', filter.teacherId.toString());
  if (filter.studentId) params.append('studentId', filter.studentId.toString());
  if (filter.departmentId) params.append('departmentId', filter.departmentId.toString());
  if (filter.facultyId) params.append('facultyId', filter.facultyId.toString());
  if (filter.sessionType) params.append('sessionType', filter.sessionType);
  if (filter.riskLevel) params.append('riskLevel', filter.riskLevel);
  if (filter.semesterId) params.append('semesterId', filter.semesterId.toString());

  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
}

export const reportsApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // STUDENT REPORTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Öğrenci ders raporu (Student/Admin)
   * GET /api/reports/student/{studentId}/course/{courseId}
   * @param filter - Opsiyonel rapor filtresi
   */
  async getStudentCourseReport(
    studentId: number,
    courseId: number,
    filter?: ReportFilter
  ): Promise<StudentCourseReport> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<StudentCourseReport>>(
      `/reports/student/${studentId}/course/${courseId}${queryString}`
    );
    return data.data!;
  },

  /**
   * Öğrenci tüm dersler raporu (Student/Admin)
   * GET /api/reports/student/{studentId}/all-courses
   * @param filter - Opsiyonel rapor filtresi
   */
  async getStudentAllCoursesReport(
    studentId: number,
    filter?: ReportFilter
  ): Promise<StudentCourseReport[]> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<StudentCourseReport[]>>(
      `/reports/student/${studentId}/all-courses${queryString}`
    );
    return data.data || [];
  },

  /**
   * Öğrenci detaylı ders raporları (Student/Admin)
   * GET /api/reports/student/{studentId}/courses-detailed
   * @param filter - Opsiyonel rapor filtresi
   */
  async getStudentDetailedCourses(
    studentId: number,
    filter?: ReportFilter
  ): Promise<StudentCourseReport[]> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<StudentCourseReport[]>>(
      `/reports/student/${studentId}/courses-detailed${queryString}`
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
   * @param filter - Opsiyonel rapor filtresi
   */
  async getCourseReport(courseId: number, filter?: ReportFilter): Promise<CourseAttendanceReport> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<CourseAttendanceReport>>(
      `/reports/course/${courseId}${queryString}`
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
   * @param filter - Opsiyonel rapor filtresi
   */
  async getTeacherAllCoursesReport(
    teacherId: number,
    filter?: ReportFilter
  ): Promise<CourseAttendanceReport[]> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<CourseAttendanceReport[]>>(
      `/reports/teacher/${teacherId}/all-courses${queryString}`
    );
    return data.data || [];
  },

  /**
   * Öğretmen detaylı dersler (Teacher/Admin)
   * GET /api/reports/teacher/{teacherId}/detailed-courses
   * @param filter - Opsiyonel rapor filtresi
   */
  async getTeacherDetailedCourses(
    teacherId: number,
    filter?: ReportFilter
  ): Promise<CourseAttendanceReport[]> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<CourseAttendanceReport[]>>(
      `/reports/teacher/${teacherId}/detailed-courses${queryString}`
    );
    return data.data || [];
  },

  /**
   * Öğretmen risk özeti (Teacher/Admin)
   * GET /api/reports/teacher/{teacherId}/risk-summary
   * @param filter - Opsiyonel rapor filtresi
   */
  async getTeacherRiskSummary(
    teacherId: number,
    filter?: ReportFilter
  ): Promise<TeacherRiskSummary> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<TeacherRiskSummary>>(
      `/reports/teacher/${teacherId}/risk-summary${queryString}`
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
   * @param filter - Opsiyonel rapor filtresi
   */
  async getAdminGeneralReport(filter?: ReportFilter): Promise<AdminReport> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<AdminReport>>(
      `/reports/Admin/general-report${queryString}`
    );
    return data.data!;
  },

  /**
   * Admin dashboard raporu (Admin)
   * GET /api/reports/Admin/dashboard
   * @param filter - Opsiyonel rapor filtresi
   */
  async getAdminDashboardReport(filter?: ReportFilter): Promise<AdminReport> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<AdminReport>>(
      `/reports/Admin/dashboard${queryString}`
    );
    return data.data!;
  },

  /**
   * Admin detaylı dersler (Admin)
   * GET /api/reports/Admin/detailed-courses
   * @param filter - Opsiyonel rapor filtresi
   */
  async getAdminDetailedCourses(filter?: ReportFilter): Promise<AdminCourseOverview[]> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<AdminCourseOverview[]>>(
      `/reports/Admin/detailed-courses${queryString}`
    );
    return data.data || [];
  },

  /**
   * Riskli öğrenciler (Admin)
   * GET /api/reports/Admin/students-at-risk
   * @param filter - Opsiyonel rapor filtresi
   */
  async getStudentsAtRisk(filter?: ReportFilter): Promise<StudentAtRiskDetail[]> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<StudentAtRiskDetail[]>>(
      `/reports/Admin/students-at-risk${queryString}`
    );
    return data.data || [];
  },

  /**
   * Admin risk özeti (Admin)
   * GET /api/reports/Admin/risk-summary
   * @param filter - Opsiyonel rapor filtresi
   */
  async getAdminRiskSummary(filter?: ReportFilter): Promise<TeacherRiskSummary> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<TeacherRiskSummary>>(
      `/reports/Admin/risk-summary${queryString}`
    );
    return data.data!;
  },

  /**
   * Admin ders özeti (Admin)
   * GET /api/reports/Admin/courses-overview
   * @param filter - Opsiyonel rapor filtresi
   */
  async getAdminCoursesOverview(filter?: ReportFilter): Promise<AdminCourseOverview[]> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<AdminCourseOverview[]>>(
      `/reports/Admin/courses-overview${queryString}`
    );
    return data.data || [];
  },

  /**
   * Admin ders oturumları (Admin)
   * GET /api/reports/Admin/course/{courseId}/sessions
   */
  async getAdminCourseSessions(courseId: number): Promise<CourseSessionSummary[]> {
    const { data } = await apiClient.get<ApiResponse<CourseSessionSummary[]>>(
      `/reports/Admin/course/${courseId}/sessions`
    );
    return data.data || [];
  },

  /**
   * Admin oturum yoklama detayları (Admin/Teacher)
   * GET /api/reports/Admin/session/{sessionId}/attendance-details
   */
  async getAdminSessionAttendanceDetails(sessionId: number): Promise<SessionAttendanceReport> {
    const { data } = await apiClient.get<ApiResponse<SessionAttendanceReport>>(
      `/reports/Admin/session/${sessionId}/attendance-details`
    );
    return data.data!;
  },

  /**
   * Sınav yoklama raporu (Admin)
   * GET /api/reports/Admin/exam-attendance?semesterId=X
   */
  async getExamAttendanceReport(semesterId: number): Promise<ExamAttendanceReport[]> {
    const { data } = await apiClient.get<ApiResponse<ExamAttendanceReport[]>>(
      `/reports/Admin/exam-attendance?semesterId=${semesterId}`
    );
    return data.data || [];
  },
};

export default reportsApi;
