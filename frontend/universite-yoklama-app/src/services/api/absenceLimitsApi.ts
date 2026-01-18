import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type { StudentAbsenceLimit } from '@/types/admin.types';

// ═══════════════════════════════════════════════════════════════════════════════
// ABSENCE LIMITS API - /api/absenceLimits endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const absenceLimitsApi = {
  /**
   * Öğrencinin belirli bir dersteki devamsızlık limiti (Student/Teacher/Admin)
   * GET /api/absenceLimits/student/{studentId}/course/{courseId}
   */
  async getStudentCourseLimits(studentId: number, courseId: number): Promise<StudentAbsenceLimit[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAbsenceLimit[]>>(
      `/absenceLimits/student/${studentId}/course/${courseId}`
    );
    return data.data || [];
  },

  /**
   * Öğrencinin tüm derslerindeki devamsızlık limitleri (Student/Admin)
   * GET /api/absenceLimits/student/{studentId}
   */
  async getStudentAllLimits(studentId: number): Promise<StudentAbsenceLimit[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAbsenceLimit[]>>(
      `/absenceLimits/student/${studentId}`
    );
    return data.data || [];
  },

  /**
   * Dersin devamsızlık limitleri (Teacher/Admin)
   * GET /api/absenceLimits/course/{courseId}
   * Backend: List<StudentAbsenceLimitDto> döner
   */
  async getCourseLimits(courseId: number): Promise<StudentAbsenceLimit[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAbsenceLimit[]>>(
      `/absenceLimits/course/${courseId}`
    );
    return data.data || [];
  },

  /**
   * Riskli öğrenciler (Admin)
   * GET /api/absenceLimits/at-risk
   * Backend: List<StudentAbsenceLimitDto> döner
   */
  async getAtRiskStudents(): Promise<StudentAbsenceLimit[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAbsenceLimit[]>>(
      '/absenceLimits/at-risk'
    );
    return data.data || [];
  },

  /**
   * Kendi devamsızlık limitlerim (Student)
   * GET /api/absenceLimits/my-absences
   */
  async getMyAbsences(): Promise<StudentAbsenceLimit[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAbsenceLimit[]>>(
      '/absenceLimits/my-absences'
    );
    return data.data || [];
  },
};

export default absenceLimitsApi;
