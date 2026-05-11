import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

export type ExamType = 'Midterm' | 'Final' | 'MakeUp' | 'Other';

export interface ExamSession {
  id: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  semesterId: number;
  teacherName?: string;
  examType: ExamType;
  examTypeName: string;
  startDateTime: string;
  endDateTime: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  notes?: string;
}

export const examApi = {
  async getExams(semesterId: number, examType?: ExamType): Promise<ExamSession[]> {
    const params = new URLSearchParams({ semesterId: semesterId.toString() });
    if (examType) params.append('examType', examType);
    const { data } = await apiClient.get<ApiResponse<ExamSession[]>>(`/exams?${params.toString()}`);
    return data.data || [];
  },

  async getExamById(id: number): Promise<ExamSession> {
    const { data } = await apiClient.get<ApiResponse<ExamSession>>(`/exams/${id}`);
    return data.data!;
  },
};

export default examApi;
