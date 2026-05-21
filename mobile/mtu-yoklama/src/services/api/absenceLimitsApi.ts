import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

export interface StudentAbsenceLimit {
  studentId: number;
  studentNumber: string;
  studentName: string;

  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;

  theoreticalAbsenceLimit?: number | null;
  theoreticalTotalSessions: number;
  theoreticalAttendedSessions: number;
  theoreticalAbsences: number;
  theoreticalRemainingAbsences?: number | null;
  theoreticalRiskLevel: 'Safe' | 'Warning' | 'Critical' | 'Exceeded';

  practicalAbsenceLimit?: number | null;
  practicalTotalSessions: number;
  practicalAttendedSessions: number;
  practicalAbsences: number;
  practicalRemainingAbsences?: number | null;
  practicalRiskLevel: 'Safe' | 'Warning' | 'Critical' | 'Exceeded';

  overallRiskLevel: 'Safe' | 'Warning' | 'Critical' | 'Exceeded';
  isAtRisk: boolean;
  isFailedByAbsence: boolean;
  failedByAbsenceAt?: string | null;
}

export const absenceLimitsApi = {
  async getMyAbsences(): Promise<StudentAbsenceLimit[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAbsenceLimit[]>>('/absenceLimits/my-absences');
    return data.data || [];
  },

  async getStudentCourseLimit(studentId: number, courseId: number): Promise<StudentAbsenceLimit | null> {
    const { data } = await apiClient.get<ApiResponse<StudentAbsenceLimit>>(
      `/absenceLimits/student/${studentId}/course/${courseId}`,
    );
    return data.data ?? null;
  },
};

export default absenceLimitsApi;
