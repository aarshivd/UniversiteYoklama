import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

export interface ExcuseFile {
  id: number;
  originalFileName: string;
  fileSize: number;
  contentType: string;
  uploadedAt: string;
}

export interface Excuse {
  id: number;
  studentId: number;
  studentName?: string;
  studentNumber?: string;
  attendanceRecordId: number;
  sessionId: number;
  courseName?: string;
  courseCode?: string;
  teacherName?: string;
  sessionType?: string;
  sessionDate: string;
  sessionStartTime: string;
  sessionEndTime: string;
  classroomName?: string;
  buildingName?: string;
  isPresent: boolean;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  adminResponse?: string;
  createdAt: string;
  reviewedAt?: string;
  files?: ExcuseFile[];
}

export interface ExcusableAttendance {
  attendanceRecordId: number;
  sessionId: number;
  courseName?: string;
  courseCode?: string;
  teacherName?: string;
  sessionType?: string;
  sessionDate: string;
  sessionStartTime: string;
  sessionEndTime: string;
  classroomName?: string;
  buildingName?: string;
  isPresent: boolean;
  isLocationValid: boolean;
  canSubmitExcuse: boolean;
  existingExcuseId?: number;
  existingExcuseStatus?: string;
}

export interface CreateExcuseDto {
  attendanceRecordId: number;
  reason: string;
  fileIds?: number[];
}

export const excusesApi = {
  async getMyExcuses(): Promise<Excuse[]> {
    const { data } = await apiClient.get<ApiResponse<Excuse[]>>('/excuse/my-excuses');
    return data.data || [];
  },

  async getExcusableSessions(): Promise<ExcusableAttendance[]> {
    const { data } = await apiClient.get<ApiResponse<ExcusableAttendance[]>>('/excuse/excusable-sessions');
    return data.data || [];
  },

  async getDetail(excuseId: number): Promise<Excuse> {
    const { data } = await apiClient.get<ApiResponse<Excuse>>(`/excuse/${excuseId}/detail`);
    return data.data!;
  },

  async create(dto: CreateExcuseDto): Promise<Excuse> {
    const { data } = await apiClient.post<ApiResponse<Excuse>>('/excuse', dto);
    return data.data!;
  },
};

export default excusesApi;
