import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

export interface SessionTemplate {
  id: number;
  courseId: number;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  sessionType: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export interface Course {
  id: number;
  courseName: string;
  courseCode: string;
  teacherId: number;
  teacherName: string;
  departmentId?: number;
  departmentName?: string;
  courseType: string;
  theoreticalAbsenceLimit?: number;
  practicalAbsenceLimit?: number;
  studentCount: number;
  totalSessionCount: number;
  theoreticalSessionCount: number;
  practicalSessionCount: number;
  isActive: boolean;
  createdDate: string;
  sessionTemplates: SessionTemplate[];
}

export const coursesApi = {
  async getByStudent(studentId: number): Promise<Course[]> {
    const { data } = await apiClient.get<ApiResponse<Course[]>>(`/courses/student/${studentId}`);
    return data.data || [];
  },

  async getById(id: number): Promise<Course> {
    const { data } = await apiClient.get<ApiResponse<Course>>(`/courses/${id}`);
    return data.data!;
  },
};

export default coursesApi;
