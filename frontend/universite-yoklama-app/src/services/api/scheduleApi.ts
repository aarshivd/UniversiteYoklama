import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  WeeklySchedule,
  ExpandedSession,
  ExpandedScheduleFilter,
  CourseSessionsResponse,
} from '@/types/schedule.types';
import type { ConflictCheckResult, CreateSessionTemplateDto, CreateSingleSessionDto } from '@/types/course.types';

// ═══════════════════════════════════════════════════════════════════════════════
// SCHEDULE API - /api/schedule endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const scheduleApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // EXPANDED SCHEDULE
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Genişletilmiş program getir (tarih aralığı)
   * GET /api/schedule/expanded
   */
  async getExpanded(filter: ExpandedScheduleFilter): Promise<ExpandedSession[]> {
    const params = new URLSearchParams();
    params.append('startDate', filter.startDate);
    params.append('endDate', filter.endDate);
    if (filter.courseId) params.append('courseId', filter.courseId.toString());
    if (filter.teacherId) params.append('teacherId', filter.teacherId.toString());
    if (filter.studentId) params.append('studentId', filter.studentId.toString());
    if (filter.classroomId) params.append('classroomId', filter.classroomId.toString());
    if (filter.sessionType) params.append('sessionType', filter.sessionType);

    const { data } = await apiClient.get<ApiResponse<ExpandedSession[]>>(
      `/schedule/expanded?${params.toString()}`
    );
    return data.data || [];
  },

  /**
   * Haftalık program getir (rol bazlı)
   * GET /api/schedule/weekly
   */
  async getWeekly(): Promise<WeeklySchedule> {
    const { data } = await apiClient.get<ApiResponse<WeeklySchedule>>('/schedule/weekly');
    return data.data!;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // TEACHER/STUDENT SESSIONS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Öğretmenin oturumlarını getir (Teacher/Admin)
   * GET /api/schedule/teacher/{teacherId}/sessions
   */
  async getTeacherSessions(
    teacherId: number,
    startDate?: string,
    endDate?: string
  ): Promise<ExpandedSession[]> {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const url = params.toString()
      ? `/schedule/teacher/${teacherId}/sessions?${params.toString()}`
      : `/schedule/teacher/${teacherId}/sessions`;

    const { data } = await apiClient.get<ApiResponse<ExpandedSession[]>>(url);
    return data.data || [];
  },

  /**
   * Öğrencinin oturumlarını getir (Student/Admin)
   * GET /api/schedule/student/{studentId}/sessions
   */
  async getStudentSessions(
    studentId: number,
    startDate?: string,
    endDate?: string
  ): Promise<ExpandedSession[]> {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const url = params.toString()
      ? `/schedule/student/${studentId}/sessions?${params.toString()}`
      : `/schedule/student/${studentId}/sessions`;

    const { data } = await apiClient.get<ApiResponse<ExpandedSession[]>>(url);
    return data.data || [];
  },

  /**
   * Dersin oturumlarını getir
   * GET /api/schedule/course/{courseId}/sessions
   */
  async getCourseSessions(courseId: number): Promise<ExpandedSession[]> {
    const { data } = await apiClient.get<ApiResponse<ExpandedSession[]>>(
      `/schedule/course/${courseId}/sessions`
    );
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // CONFLICT CHECK (Admin)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Oturum şablonu çakışma kontrolü (Admin)
   * GET /api/schedule/check-conflict
   */
  async checkTemplateConflict(
    templateData: CreateSessionTemplateDto & { teacherId: number; courseId?: number }
  ): Promise<ConflictCheckResult> {
    const params = new URLSearchParams();
    params.append('dayOfWeek', templateData.dayOfWeek.toString());
    params.append('startTime', templateData.startTime);
    params.append('endTime', templateData.endTime);
    params.append('classroomId', templateData.classroomId.toString());
    params.append('teacherId', templateData.teacherId.toString());
    if (templateData.courseId) params.append('courseId', templateData.courseId.toString());

    const { data } = await apiClient.get<ApiResponse<ConflictCheckResult>>(
      `/schedule/check-conflict?${params.toString()}`
    );
    return data.data!;
  },

  /**
   * Tek seferlik oturum çakışma kontrolü (Admin)
   * GET /api/schedule/check-single-session-conflict
   */
  async checkSingleSessionConflict(
    sessionData: CreateSingleSessionDto & { teacherId: number; courseId?: number }
  ): Promise<ConflictCheckResult> {
    const params = new URLSearchParams();
    params.append('date', sessionData.date);
    params.append('startTime', sessionData.startTime);
    params.append('endTime', sessionData.endTime);
    params.append('classroomId', sessionData.classroomId.toString());
    params.append('teacherId', sessionData.teacherId.toString());
    if (sessionData.courseId) params.append('courseId', sessionData.courseId.toString());

    const { data } = await apiClient.get<ApiResponse<ConflictCheckResult>>(
      `/schedule/check-single-session-conflict?${params.toString()}`
    );
    return data.data!;
  },
};

export default scheduleApi;
