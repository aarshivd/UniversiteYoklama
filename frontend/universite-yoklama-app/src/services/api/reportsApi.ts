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

  
  async getStudentCourseSessions(studentId: number, courseId: number): Promise<StudentSessionDetail[]> {
    const { data } = await apiClient.get<ApiResponse<StudentSessionDetail[]>>(
      `/reports/student/${studentId}/course/${courseId}/sessions`
    );
    return data.data || [];
  },


  
  async getCourseReport(courseId: number, filter?: ReportFilter): Promise<CourseAttendanceReport> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<CourseAttendanceReport>>(
      `/reports/course/${courseId}${queryString}`
    );
    return data.data!;
  },

  
  async getCourseRiskAnalysis(courseId: number): Promise<CourseRiskAnalysis> {
    const { data } = await apiClient.get<ApiResponse<CourseRiskAnalysis>>(
      `/reports/course/${courseId}/risk-analysis`
    );
    return data.data!;
  },


  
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

  
  async getTeacherCoursesOverview(teacherId: number): Promise<TeacherCourseOverview> {
    const { data } = await apiClient.get<ApiResponse<TeacherCourseOverview>>(
      `/reports/teacher/${teacherId}/courses-overview`
    );
    return data.data!;
  },

  
  async getTeacherCourseSessions(teacherId: number, courseId: number): Promise<TeacherSessionSummary[]> {
    const { data } = await apiClient.get<ApiResponse<TeacherSessionSummary[]>>(
      `/reports/teacher/${teacherId}/course/${courseId}/sessions`
    );
    return data.data || [];
  },


  
  async getSessionReport(sessionId: number): Promise<DetailedSessionReport> {
    const { data } = await apiClient.get<ApiResponse<DetailedSessionReport>>(
      `/reports/session/${sessionId}`
    );
    return data.data!;
  },

  
  async getDetailedSessionReport(sessionId: number): Promise<DetailedSessionReport> {
    const { data } = await apiClient.get<ApiResponse<DetailedSessionReport>>(
      `/reports/session/${sessionId}/detailed`
    );
    return data.data!;
  },


  
  async getAdminGeneralReport(filter?: ReportFilter): Promise<AdminReport> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<AdminReport>>(
      `/reports/Admin/general-report${queryString}`
    );
    return data.data!;
  },

  
  async getAdminDashboardReport(filter?: ReportFilter): Promise<AdminReport> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<AdminReport>>(
      `/reports/Admin/dashboard${queryString}`
    );
    return data.data!;
  },

  
  async getAdminDetailedCourses(filter?: ReportFilter): Promise<AdminCourseOverview[]> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<AdminCourseOverview[]>>(
      `/reports/Admin/detailed-courses${queryString}`
    );
    return data.data || [];
  },

  
  async getStudentsAtRisk(filter?: ReportFilter): Promise<StudentAtRiskDetail[]> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<StudentAtRiskDetail[]>>(
      `/reports/Admin/students-at-risk${queryString}`
    );
    return data.data || [];
  },

  
  async getAdminRiskSummary(filter?: ReportFilter): Promise<TeacherRiskSummary> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<TeacherRiskSummary>>(
      `/reports/Admin/risk-summary${queryString}`
    );
    return data.data!;
  },

  
  async getAdminCoursesOverview(filter?: ReportFilter): Promise<AdminCourseOverview[]> {
    const queryString = buildFilterQueryString(filter);
    const { data } = await apiClient.get<ApiResponse<AdminCourseOverview[]>>(
      `/reports/Admin/courses-overview${queryString}`
    );
    return data.data || [];
  },

  
  async getAdminCourseSessions(courseId: number): Promise<CourseSessionSummary[]> {
    const { data } = await apiClient.get<ApiResponse<CourseSessionSummary[]>>(
      `/reports/Admin/course/${courseId}/sessions`
    );
    return data.data || [];
  },

  
  async getAdminSessionAttendanceDetails(sessionId: number): Promise<SessionAttendanceReport> {
    const { data } = await apiClient.get<ApiResponse<SessionAttendanceReport>>(
      `/reports/Admin/session/${sessionId}/attendance-details`
    );
    return data.data!;
  },

  
  async getExamAttendanceReport(semesterId: number): Promise<ExamAttendanceReport[]> {
    const { data } = await apiClient.get<ApiResponse<ExamAttendanceReport[]>>(
      `/reports/Admin/exam-attendance?semesterId=${semesterId}`
    );
    return data.data || [];
  },
};

export default reportsApi;

