import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  Faculty,
  FacultyWithDepartments,
  CreateFacultyDto,
  UpdateFacultyDto,
  Department,
} from '@/types/faculty.types';


export const facultiesApi = {

  
  async getAll(): Promise<Faculty[]> {
    const { data } = await apiClient.get<ApiResponse<Faculty[]>>('/faculties');
    return data.data || [];
  },

  
  async getWithDepartments(id: number): Promise<FacultyWithDepartments> {
    const { data } = await apiClient.get<ApiResponse<FacultyWithDepartments>>(
      `/faculties/${id}/with-departments`
    );
    return data.data!;
  },

  
  async getDepartments(facultyId: number): Promise<Department[]> {
    const { data } = await apiClient.get<ApiResponse<Department[]>>(
      `/faculties/${facultyId}/departments`
    );
    return data.data || [];
  },


  
  async create(dto: CreateFacultyDto): Promise<Faculty> {
    const { data } = await apiClient.post<ApiResponse<Faculty>>('/faculties', dto);
    return data.data!;
  },

  
  async update(id: number, dto: UpdateFacultyDto): Promise<Faculty> {
    const { data } = await apiClient.put<ApiResponse<Faculty>>(`/faculties/${id}`, dto);
    return data.data!;
  },

  
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/faculties/${id}`);
  },
};

export default facultiesApi;

