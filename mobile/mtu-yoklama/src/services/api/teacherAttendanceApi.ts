import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  UpcomingSession,
  UpcomingExamSession,
  AttendanceSession,
  LiveSessionData,
  RefreshQrResult,
  StartAttendanceDto,
  StartExamAttendanceDto,
  FinalizeAttendanceDto,
} from '@/types/teacher.types';

export const teacherAttendanceApi = {
  async getUpcomingSessions(): Promise<UpcomingSession[]> {
    const { data } = await apiClient.get<ApiResponse<UpcomingSession[]>>(
      '/attendance/upcoming-sessions',
    );
    return data.data ?? [];
  },

  async getUpcomingExams(): Promise<UpcomingExamSession[]> {
    const { data } = await apiClient.get<ApiResponse<UpcomingExamSession[]>>(
      '/attendance/upcoming-exams',
    );
    return data.data ?? [];
  },

  async startFromTemplate(dto: StartAttendanceDto): Promise<AttendanceSession> {
    const { data } = await apiClient.post<ApiResponse<AttendanceSession>>(
      '/attendance/start-from-template',
      dto,
    );
    return data.data!;
  },

  async startExamSession(dto: StartExamAttendanceDto): Promise<AttendanceSession> {
    const { data } = await apiClient.post<ApiResponse<AttendanceSession>>(
      '/attendance/start-exam-session',
      dto,
    );
    return data.data!;
  },

  async endSession(sessionId: number): Promise<void> {
    await apiClient.post<ApiResponse<string>>(`/attendance/end-session/${sessionId}`);
  },

  async refreshQr(sessionId: number): Promise<RefreshQrResult> {
    const { data } = await apiClient.post<ApiResponse<RefreshQrResult>>(
      `/attendance/${sessionId}/refresh-qr`,
    );
    return data.data!;
  },

  /**
   * QR otomatik yenileme aktif/pasif. Açıkken client'lar 5 saniyede bir
   * refreshQr çağırır. State değişikliği SignalR ile diğer cihazlara broadcast edilir.
   */
  async setAutoRefresh(sessionId: number, enabled: boolean): Promise<boolean> {
    const { data } = await apiClient.post<ApiResponse<boolean>>(
      `/attendance/${sessionId}/auto-refresh`,
      { enabled },
    );
    return data.data ?? false;
  },

  async getSessionLive(sessionId: number): Promise<LiveSessionData> {
    const { data } = await apiClient.get<ApiResponse<LiveSessionData>>(
      `/attendance/session/${sessionId}/live`,
    );
    return data.data!;
  },

  async finalizeSession(sessionId: number, dto: FinalizeAttendanceDto): Promise<void> {
    await apiClient.post<ApiResponse<unknown>>(
      `/attendance/session/${sessionId}/finalize`,
      dto,
    );
  },

  async getTeacherCoursesStatus(teacherId: number): Promise<AttendanceSession[]> {
    const { data } = await apiClient.get<ApiResponse<AttendanceSession[]>>(
      `/attendance/teacher-courses-status/${teacherId}`,
    );
    return data.data ?? [];
  },
};

export default teacherAttendanceApi;
