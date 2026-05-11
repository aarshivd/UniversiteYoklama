import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  ExamSession,
  CreateExamSessionDto,
  UpdateExamSessionDto,
  ExamBatchValidationRequest,
  ExamBatchValidationResult,
  ExamBatchApplyResult,
  CourseExamStatus,
  ExamType,
} from '@/types/exam.types';
import type { ConflictCheckResult } from '@/types/course.types';


export const examApi = {

  
  async getExams(semesterId: number, examType?: ExamType): Promise<ExamSession[]> {
    const params = new URLSearchParams();
    params.append('semesterId', semesterId.toString());
    if (examType) params.append('examType', examType);

    const { data } = await apiClient.get<ApiResponse<ExamSession[]>>(
      `/exams?${params.toString()}`
    );
    return data.data || [];
  },

  
  async getExamById(id: number): Promise<ExamSession> {
    const { data } = await apiClient.get<ApiResponse<ExamSession>>(`/exams/${id}`);
    return data.data!;
  },

  
  async createExam(dto: CreateExamSessionDto): Promise<ExamSession> {
    const { data } = await apiClient.post<ApiResponse<ExamSession>>('/exams', dto);
    return data.data!;
  },

  
  async updateExam(id: number, dto: UpdateExamSessionDto): Promise<ExamSession> {
    const { data } = await apiClient.put<ApiResponse<ExamSession>>(`/exams/${id}`, dto);
    return data.data!;
  },

  
  async deleteExam(id: number): Promise<void> {
    await apiClient.delete(`/exams/${id}`);
  },


  
  async checkConflict(params: {
    teacherId?: number;
    classroomId: number;
    startDateTime: string;
    endDateTime: string;
    excludeId?: number;
  }): Promise<ConflictCheckResult> {
    const qp = new URLSearchParams();
    if (params.teacherId) qp.append('teacherId', params.teacherId.toString());
    qp.append('classroomId', params.classroomId.toString());
    qp.append('startDateTime', params.startDateTime);
    qp.append('endDateTime', params.endDateTime);
    if (params.excludeId) qp.append('excludeId', params.excludeId.toString());

    const { data } = await apiClient.get<ApiResponse<ConflictCheckResult>>(
      `/exams/check-conflict?${qp.toString()}`
    );
    return data.data!;
  },


  
  async validateBatch(request: ExamBatchValidationRequest): Promise<ExamBatchValidationResult> {
    const { data } = await apiClient.post<ApiResponse<ExamBatchValidationResult>>(
      '/exams/validate-batch',
      request
    );
    return data.data!;
  },

  
  async applyBatch(request: ExamBatchValidationRequest): Promise<ExamBatchApplyResult> {
    const { data } = await apiClient.post<ApiResponse<ExamBatchApplyResult>>(
      '/exams/apply-batch',
      request
    );
    return data.data!;
  },


  
  async getCourseExamStatuses(semesterId: number): Promise<CourseExamStatus[]> {
    const { data } = await apiClient.get<ApiResponse<CourseExamStatus[]>>(
      `/exams/semester/${semesterId}/courses`
    );
    return data.data || [];
  },


  
  async autoCreateExams(semesterId: number): Promise<void> {
    await apiClient.post(`/exams/auto-create/${semesterId}`);
  },
};

export default examApi;

