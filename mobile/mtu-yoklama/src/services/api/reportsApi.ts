import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

export interface StudentCourseReport {
  studentId: number;
  studentName: string;
  studentNumber: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  courseType: string;
  teacherName: string;
  totalSessions: number;
  attendedSessions: number;
  missedSessions: number;
  attendancePercentage: number;
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  theoreticalAbsences: number;
  practicalAbsences: number;
  riskLevel?: string;
}

export const reportsApi = {
  async getStudentAllCoursesReport(studentId: number, semesterId?: number): Promise<StudentCourseReport[]> {
    const qs = semesterId ? `?semesterId=${semesterId}` : '';
    const { data } = await apiClient.get<ApiResponse<StudentCourseReport[]>>(
      `/reports/student/${studentId}/all-courses${qs}`
    );
    return data.data || [];
  },

  async getStudentCourseReport(studentId: number, courseId: number): Promise<StudentCourseReport | null> {
    const { data } = await apiClient.get<ApiResponse<StudentCourseReport>>(
      `/reports/student/${studentId}/course/${courseId}`
    );
    return data.data ?? null;
  },
};

export default reportsApi;
