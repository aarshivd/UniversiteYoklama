import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

// M1 fix: backend ile aligned enum (Faz 1 B1)
export enum Term {
  Fall = 1,
  Spring = 2,
}

export enum SemesterStatus {
  Planned = 1,
  Active = 2,
  Completed = 3,
  Archived = 4,
}

export enum InstructionType {
  Regular = 1,
  Intensive = 2,
}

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
  status: 'Gelecek' | 'Aktif' | 'Geçmiş' | string;  // backward-compat string
  departmentId: number;
  midtermStartDate?: string | null;
  midtermEndDate?: string | null;
  finalStartDate?: string | null;
  finalEndDate?: string | null;
  makeupStartDate?: string | null;
  makeupEndDate?: string | null;

  // M1 fix: yoklama-odaklı yeni alanlar
  term?: Term;
  statusEnum?: SemesterStatus;
  instructionType?: InstructionType;
  teachingWeeks?: number;
  attendanceThresholdTheory?: number;
  attendanceThresholdPractice?: number;
  semesterBreakStart?: string | null;
  semesterBreakEnd?: string | null;
  updatedAt?: string | null;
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
