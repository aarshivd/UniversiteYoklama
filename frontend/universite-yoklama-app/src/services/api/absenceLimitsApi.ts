import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type { StudentAbsenceLimit } from '@/types/admin.types';


export const absenceLimitsApi = {
  
  async getStudentCourseLimits(studentId: number, courseId: number): Promise<StudentAbsenceLimit[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAbsenceLimit[]>>(
      `/absenceLimits/student/${studentId}/course/${courseId}`
    );
    return data.data || [];
  },

  
  async getStudentAllLimits(studentId: number): Promise<StudentAbsenceLimit[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAbsenceLimit[]>>(
      `/absenceLimits/student/${studentId}`
    );
    return data.data || [];
  },

  
  async getCourseLimits(courseId: number): Promise<StudentAbsenceLimit[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAbsenceLimit[]>>(
      `/absenceLimits/course/${courseId}`
    );
    return data.data || [];
  },

  
  async getAtRiskStudents(): Promise<StudentAbsenceLimit[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAbsenceLimit[]>>(
      '/absenceLimits/at-risk'
    );
    return data.data || [];
  },

  
  async getMyAbsences(): Promise<StudentAbsenceLimit[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAbsenceLimit[]>>(
      '/absenceLimits/my-absences'
    );
    return data.data || [];
  },
};

export default absenceLimitsApi;

