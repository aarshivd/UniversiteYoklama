import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  Classroom,
  CreateClassroomDto,
  UpdateClassroomDto,
} from '@/types/classroom.types';


export const classroomsApi = {
  
  async getAll(): Promise<Classroom[]> {
    const { data } = await apiClient.get<ApiResponse<Classroom[]>>('/classrooms');
    return data.data || [];
  },

  
  async getById(id: number): Promise<Classroom> {
    const { data } = await apiClient.get<ApiResponse<Classroom>>(`/classrooms/${id}`);
    return data.data!;
  },

  
  async create(dto: CreateClassroomDto): Promise<Classroom> {
    const { data } = await apiClient.post<ApiResponse<Classroom>>('/classrooms', dto);
    return data.data!;
  },

  
  async update(id: number, dto: UpdateClassroomDto): Promise<Classroom> {
    const { data } = await apiClient.put<ApiResponse<Classroom>>(`/classrooms/${id}`, dto);
    return data.data!;
  },

  
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/classrooms/${id}`);
  },
};

export default classroomsApi;

