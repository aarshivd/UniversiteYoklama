import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  WeeklySchedule,
  ExpandedSession,
  ExpandedScheduleFilter,
} from '@/types/schedule.types';
import type { ConflictCheckResult, CreateSessionTemplateDto } from '@/types/course.types';
import type { BatchValidationRequest, BatchValidationResult, BatchApplyResult } from '@/pages/admin/SchedulePlanner/types';


export const scheduleApi = {

  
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

  
  async getWeekly(): Promise<WeeklySchedule> {
    const { data } = await apiClient.get<ApiResponse<WeeklySchedule>>('/schedule/weekly');
    return data.data!;
  },


  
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

  
  async getCourseSessions(courseId: number): Promise<ExpandedSession[]> {
    const { data } = await apiClient.get<ApiResponse<ExpandedSession[]>>(
      `/schedule/course/${courseId}/sessions`
    );
    return data.data || [];
  },


  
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

  
  async checkSingleSessionConflict(params: {
    date: string;
    startTime: string;
    endTime: string;
    classroomId: number;
    teacherId: number;
    courseId?: number;
    excludeTemplateId?: number;
    excludeSingleSessionId?: number;
  }): Promise<ConflictCheckResult> {
    const qp = new URLSearchParams();
    qp.append('startDateTime', `${params.date}T${params.startTime}:00`);
    qp.append('endDateTime', `${params.date}T${params.endTime}:00`);
    qp.append('classroomId', params.classroomId.toString());
    qp.append('teacherId', params.teacherId.toString());
    if (params.courseId) qp.append('courseId', params.courseId.toString());
    if (params.excludeTemplateId) qp.append('excludeTemplateId', params.excludeTemplateId.toString());
    if (params.excludeSingleSessionId) qp.append('excludeSingleSessionId', params.excludeSingleSessionId.toString());

    const { data } = await apiClient.get<ApiResponse<ConflictCheckResult>>(
      `/schedule/check-single-session-conflict?${qp.toString()}`
    );
    return data.data!;
  },

  
  async validateBatch(request: BatchValidationRequest): Promise<BatchValidationResult> {
    const { data } = await apiClient.post<ApiResponse<BatchValidationResult>>(
      '/schedule/validate-batch',
      request
    );
    return data.data!;
  },

  
  async applyBatch(request: BatchValidationRequest): Promise<BatchApplyResult> {
    const { data } = await apiClient.post<ApiResponse<BatchApplyResult>>(
      '/schedule/apply-batch',
      request
    );
    return data.data!;
  },
};

export default scheduleApi;

