import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

export interface ExpandedSession {
  id: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  teacherId: number;
  teacherName: string;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  sessionType: string;
  date: string;
  startTime: string;
  endTime: string;
  dayOfWeek: number;
  isActive: boolean;
  isSingleSession: boolean;
  attendanceSessionId?: number;
  hasActiveAttendance: boolean;
  hasOverride?: boolean;
  isCancelled?: boolean;
  overrideId?: number | null;
  overrideClassroomId?: number | null;
  overrideClassroomName?: string | null;
  overrideBuildingName?: string | null;
  overrideStartTimeValue?: string | null;
  overrideEndTimeValue?: string | null;
  overrideTeacherId?: number | null;
  overrideTeacherName?: string | null;
  overrideNotes?: string | null;
  canCheckIn?: boolean;
  originalClassroomId?: number | null;
  originalClassroomName?: string | null;
}

export const scheduleApi = {
  async getStudentSessions(studentId: number, startDate?: string, endDate?: string): Promise<ExpandedSession[]> {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    const query = params.toString();
    const url = query
      ? `/schedule/student/${studentId}/sessions?${query}`
      : `/schedule/student/${studentId}/sessions`;
    const { data } = await apiClient.get<ApiResponse<ExpandedSession[]>>(url);
    return data.data || [];
  },

  async getCourseSessions(courseId: number): Promise<ExpandedSession[]> {
    const { data } = await apiClient.get<ApiResponse<ExpandedSession[]>>(
      `/schedule/course/${courseId}/sessions`
    );
    return data.data || [];
  },
};

export default scheduleApi;
