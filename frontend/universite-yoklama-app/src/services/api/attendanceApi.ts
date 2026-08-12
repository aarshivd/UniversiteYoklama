import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  StartAttendanceDto,
  StartAttendanceRequest,
  SubmitAttendanceDto,
  AttendanceSubmitWithCodeDto,
  AttendanceSession,
  AttendanceRecord,
  AttendanceResponse,
  AttendanceAttempt,
  StudentAttendance,
  TeacherCourseStatus,
  UpcomingSession,
  RefreshQrResult,
  AdminBulkUpdateAttendanceDto,
  AdminAttendanceUpdateResultDto,
  StartBlockRequest,
  BlockAttendanceSession,
  BlockMember,
} from '@/types/attendance.types';


export const attendanceApi = {

  
  async startSession(dto: StartAttendanceDto): Promise<AttendanceSession> {
    const { data } = await apiClient.post<ApiResponse<AttendanceSession>>(
      '/attendance/start-session',
      dto
    );
    return data.data!;
  },

  
  async getSessionLive(sessionId: number): Promise<any> {
    const { data } = await apiClient.get<ApiResponse<any>>(
      `/attendance/session/${sessionId}/live`
    );
    return data.data!;
  },

  
  async endSession(
    sessionId: number,
    dto?: { markAbsentForNotAttended: boolean }
  ): Promise<{ totalPresent?: number; totalAbsent?: number; markedAbsentCount?: number }> {
    const { data } = await apiClient.post<ApiResponse<any>>(
      `/attendance/end-session/${sessionId}`,
      dto
    );
    return data.data || {};
  },

  
  async refreshQrCode(sessionId: number): Promise<{ qrCodeData: string; qrCodeExpiry: string }> {
    const { data } = await apiClient.post<ApiResponse<{ qrCodeData: string; qrCodeExpiry: string }>>(
      `/attendance/session/${sessionId}/refresh-qr`
    );
    return data.data!;
  },

  
  async getUpcomingSessions(semesterId?: number): Promise<UpcomingSession[]> {
    const url = semesterId ? `/attendance/upcoming-sessions?semesterId=${semesterId}` : '/attendance/upcoming-sessions';
    const { data } = await apiClient.get<ApiResponse<UpcomingSession[]>>(url);
    return data.data || [];
  },

  
  async startFromTemplate(dto: StartAttendanceRequest): Promise<AttendanceSession> {
    const { data } = await apiClient.post<ApiResponse<AttendanceSession>>(
      '/attendance/start-from-template',
      dto
    );
    return data.data!;
  },

  async startBlock(dto: StartBlockRequest): Promise<BlockAttendanceSession> {
    const { data } = await apiClient.post<ApiResponse<BlockAttendanceSession>>(
      '/attendance/start-block',
      dto
    );
    return data.data!;
  },

  async getBlockMembers(sessionId: number): Promise<BlockMember[]> {
    const { data } = await apiClient.get<ApiResponse<BlockMember[]>>(
      `/attendance/session/${sessionId}/block-members`
    );
    return data.data || [];
  },

  
  async startExamSession(examSessionId: number, durationMinutes: number): Promise<AttendanceSession> {
    const { data } = await apiClient.post<ApiResponse<AttendanceSession>>(
      '/attendance/start-exam-session',
      { examSessionId, durationMinutes }
    );
    return data.data!;
  },

  
  async refreshQrSimple(sessionId: number): Promise<RefreshQrResult> {
    const { data } = await apiClient.post<ApiResponse<RefreshQrResult>>(
      `/attendance/${sessionId}/refresh-qr`
    );
    return data.data!;
  },

  
  async setAutoRefresh(sessionId: number, enabled: boolean): Promise<boolean> {
    const { data } = await apiClient.post<ApiResponse<boolean>>(
      `/attendance/${sessionId}/auto-refresh`,
      { enabled }
    );
    return data.data ?? false;
  },

  
  async getTeacherCoursesStatus(teacherId: number, semesterId?: number): Promise<TeacherCourseStatus[]> {
    const url = semesterId 
      ? `/attendance/teacher-courses-status/${teacherId}?semesterId=${semesterId}`
      : `/attendance/teacher-courses-status/${teacherId}`;
    const { data } = await apiClient.get<ApiResponse<TeacherCourseStatus[]>>(url);
    return data.data || [];
  },

  
  async finalizeSession(
    sessionId: number,
    dto: { verifiedStudentIds: number[] }
  ): Promise<{ verifiedCount: number; rejectedCount: number; absentCount: number }> {
    const { data } = await apiClient.post<
      ApiResponse<{ verifiedCount: number; rejectedCount: number; absentCount: number }>
    >(`/attendance/session/${sessionId}/finalize`, dto);
    return data.data ?? (data as any);
  },


  
  async submit(dto: SubmitAttendanceDto): Promise<AttendanceRecord> {
    const { data } = await apiClient.post<ApiResponse<AttendanceRecord>>(
      '/attendance/submit',
      dto
    );
    return data.data!;
  },

  
  async submitWithCode(dto: AttendanceSubmitWithCodeDto): Promise<AttendanceResponse> {
    const { data } = await apiClient.post<ApiResponse<AttendanceResponse>>(
      '/attendance/submit-with-code',
      dto
    );
    return data.data!;
  },

  
  async markAttendance(sessionId: number, latitude?: number, longitude?: number): Promise<AttendanceResponse> {
    const { data } = await apiClient.post<ApiResponse<AttendanceResponse>>(
      '/attendance/mark',
      { sessionId, latitude, longitude }
    );
    return data.data!;
  },


  
  async getStudentCourseHistory(studentId: number, courseId: number): Promise<StudentAttendance[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAttendance[]>>(
      `/attendance/student-history/${studentId}/${courseId}`
    );
    return data.data || [];
  },

  
  async getStudentHistory(studentId: number, semesterId?: number): Promise<StudentAttendance[]> {
    const params = new URLSearchParams();
    if (semesterId) params.append('semesterId', semesterId.toString());

    const { data } = await apiClient.get<ApiResponse<StudentAttendance[]>>(
      `/attendance/student/${studentId}?${params.toString()}`
    );
    return data.data || [];
  },

  
  async getStudentUnexcusedRecords(studentId: number): Promise<AttendanceRecord[]> {
    const { data } = await apiClient.get<ApiResponse<AttendanceRecord[]>>(
      `/attendance/student/${studentId}/unexcused`
    );
    return data.data || [];
  },

  
  async getAttempts(sessionId: number, studentId: number): Promise<AttendanceAttempt[]> {
    const { data } = await apiClient.get<ApiResponse<AttendanceAttempt[]>>(
      `/attendance/attempts/${sessionId}/${studentId}`
    );
    return data.data || [];
  },


  
  async adminBulkUpdateStatus(dto: AdminBulkUpdateAttendanceDto): Promise<AdminAttendanceUpdateResultDto> {
    const { data } = await apiClient.put<ApiResponse<AdminAttendanceUpdateResultDto>>(
      '/attendance/admin/bulk-update-status',
      dto
    );
    return data.data!;
  },
};

export default attendanceApi;

