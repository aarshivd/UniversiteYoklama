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
} from '@/types/attendance.types';

// ═══════════════════════════════════════════════════════════════════════════════
// ATTENDANCE API - /api/attendance endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const attendanceApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // TEACHER ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Yoklama oturumu başlat (Teacher)
   * POST /api/attendance/start-session
   */
  async startSession(dto: StartAttendanceDto): Promise<AttendanceSession> {
    const { data } = await apiClient.post<ApiResponse<AttendanceSession>>(
      '/attendance/start-session',
      dto
    );
    return data.data!;
  },

  /**
   * Aktif oturum bilgilerini getir (Teacher)
   * GET /api/attendance/session/{sessionId}/live
   */
  async getSessionLive(sessionId: number): Promise<any> {
    const { data } = await apiClient.get<ApiResponse<any>>(
      `/attendance/session/${sessionId}/live`
    );
    return data.data!;
  },

  /**
   * Yoklama oturumunu sonlandır (Teacher)
   * POST /api/attendance/end-session/{sessionId}
   */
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

  /**
   * QR kodu yenile (Teacher) - Eski endpoint
   * POST /api/attendance/session/{sessionId}/refresh-qr
   */
  async refreshQrCode(sessionId: number): Promise<{ qrCodeData: string; qrCodeExpiry: string }> {
    const { data } = await apiClient.post<ApiResponse<{ qrCodeData: string; qrCodeExpiry: string }>>(
      `/attendance/session/${sessionId}/refresh-qr`
    );
    return data.data!;
  },

  /**
   * Yaklaşan oturumları getir (Teacher)
   * Sadece 30 dakika içinde başlayacak veya şu an devam eden oturumları döndürür
   * GET /api/attendance/upcoming-sessions
   */
  async getUpcomingSessions(): Promise<UpcomingSession[]> {
    const { data } = await apiClient.get<ApiResponse<UpcomingSession[]>>(
      '/attendance/upcoming-sessions'
    );
    return data.data || [];
  },

  /**
   * SessionTemplate ile yoklama başlat (Teacher) - Sadeleştirilmiş
   * POST /api/attendance/start-from-template
   */
  async startFromTemplate(dto: StartAttendanceRequest): Promise<AttendanceSession> {
    const { data } = await apiClient.post<ApiResponse<AttendanceSession>>(
      '/attendance/start-from-template',
      dto
    );
    return data.data!;
  },

  /**
   * QR kodu yenile - Basitleştirilmiş (Teacher)
   * POST /api/attendance/{sessionId}/refresh-qr
   */
  async refreshQrSimple(sessionId: number): Promise<RefreshQrResult> {
    const { data } = await apiClient.post<ApiResponse<RefreshQrResult>>(
      `/attendance/${sessionId}/refresh-qr`
    );
    return data.data!;
  },

  /**
   * Öğretmenin ders durumlarını getir (Teacher/Admin)
   * GET /api/attendance/teacher-courses-status/{teacherId}
   */
  async getTeacherCoursesStatus(teacherId: number): Promise<TeacherCourseStatus[]> {
    const { data } = await apiClient.get<ApiResponse<TeacherCourseStatus[]>>(
      `/attendance/teacher-courses-status/${teacherId}`
    );
    return data.data || [];
  },

  /**
   * Oturum katılımcılarını getir (Teacher/Admin)
   * GET /api/attendance/session/{sessionId}/records
   */
  async getSessionRecords(sessionId: number): Promise<AttendanceRecord[]> {
    // Note: This might be under a different endpoint, adjust if needed
    const { data } = await apiClient.get<ApiResponse<AttendanceRecord[]>>(
      `/attendance/session/${sessionId}/records`
    );
    return data.data || [];
  },

  /**
   * Yoklamayı doğrula ve oturumu sonlandır (Teacher/Admin)
   * POST /api/attendance/session/{sessionId}/finalize
   */
  async finalizeSession(
    sessionId: number,
    dto: { verifiedStudentIds: number[] }
  ): Promise<{ verifiedCount: number; rejectedCount: number; absentCount: number }> {
    const { data } = await apiClient.post<
      ApiResponse<{ verifiedCount: number; rejectedCount: number; absentCount: number }>
    >(`/attendance/session/${sessionId}/finalize`, dto);
    return data.data ?? (data as any);
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // STUDENT ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * QR kod ile yoklama ver (Student)
   * POST /api/attendance/submit
   */
  async submit(dto: SubmitAttendanceDto): Promise<AttendanceRecord> {
    const { data } = await apiClient.post<ApiResponse<AttendanceRecord>>(
      '/attendance/submit',
      dto
    );
    return data.data!;
  },

  /**
   * Oturum kodu ile yoklama ver (Student)
   * POST /api/attendance/submit-with-code
   */
  async submitWithCode(dto: AttendanceSubmitWithCodeDto): Promise<AttendanceResponse> {
    const { data } = await apiClient.post<ApiResponse<AttendanceResponse>>(
      '/attendance/submit-with-code',
      dto
    );
    return data.data!;
  },

  /**
   * Yoklama işaretle (Student)
   * POST /api/attendance/mark
   */
  async markAttendance(sessionId: number, latitude?: number, longitude?: number): Promise<AttendanceResponse> {
    const { data } = await apiClient.post<ApiResponse<AttendanceResponse>>(
      '/attendance/mark',
      { sessionId, latitude, longitude }
    );
    return data.data!;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // SHARED ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Öğrenci yoklama geçmişi (Student/Teacher/Admin)
   * GET /api/attendance/student-history/{studentId}/{courseId}
   */
  async getStudentCourseHistory(studentId: number, courseId: number): Promise<StudentAttendance[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAttendance[]>>(
      `/attendance/student-history/${studentId}/${courseId}`
    );
    return data.data || [];
  },

  /**
   * Öğrencinin tüm yoklama geçmişi
   * GET /api/attendance/student/{studentId}
   */
  async getStudentHistory(studentId: number): Promise<StudentAttendance[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAttendance[]>>(
      `/attendance/student/${studentId}`
    );
    return data.data || [];
  },

  /**
   * Öğrencinin mazeretli olmayan devamsızlıklarını getir (Student/Admin)
   * GET /api/attendance/student/{studentId}/unexcused
   */
  async getStudentUnexcusedRecords(studentId: number): Promise<AttendanceRecord[]> {
    const { data } = await apiClient.get<ApiResponse<AttendanceRecord[]>>(
      `/attendance/student/${studentId}/unexcused`
    );
    return data.data || [];
  },

  /**
   * Yoklama denemelerini getir
   * GET /api/attendance/attempts/{sessionId}/{studentId}
   */
  async getAttempts(sessionId: number, studentId: number): Promise<AttendanceAttempt[]> {
    const { data } = await apiClient.get<ApiResponse<AttendanceAttempt[]>>(
      `/attendance/attempts/${sessionId}/${studentId}`
    );
    return data.data || [];
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // ADMIN ATTENDANCE MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Admin: Yoklama durumlarını toplu güncelle
   * PUT /api/attendance/admin/bulk-update-status
   */
  async adminBulkUpdateStatus(dto: AdminBulkUpdateAttendanceDto): Promise<AdminAttendanceUpdateResultDto> {
    const { data } = await apiClient.put<ApiResponse<AdminAttendanceUpdateResultDto>>(
      '/attendance/admin/bulk-update-status',
      dto
    );
    return data.data!;
  },
};

export default attendanceApi;
