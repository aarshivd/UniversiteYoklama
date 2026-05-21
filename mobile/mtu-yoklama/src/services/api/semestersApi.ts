import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

export interface Semester {
  id: number;
  semesterCode: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  isActive: boolean;
  academicYear: string;
  totalWeeks: number;
  status: 'Gelecek' | 'Aktif' | 'Geçmiş' | string;
  departmentId: number;
  midtermStartDate?: string | null;
  midtermEndDate?: string | null;
  finalStartDate?: string | null;
  finalEndDate?: string | null;
  makeupStartDate?: string | null;
  makeupEndDate?: string | null;
}

export const semestersApi = {
  async getAll(): Promise<Semester[]> {
    const { data } = await apiClient.get<ApiResponse<Semester[]>>('/semesters');
    return data.data || [];
  },

  async getCurrent(): Promise<Semester | null> {
    const { data } = await apiClient.get<ApiResponse<Semester>>('/semesters/current');
    return data.data ?? null;
  },

  async getById(id: number): Promise<Semester | null> {
    const { data } = await apiClient.get<ApiResponse<Semester>>(`/semesters/${id}`);
    return data.data ?? null;
  },
};

export default semestersApi;
