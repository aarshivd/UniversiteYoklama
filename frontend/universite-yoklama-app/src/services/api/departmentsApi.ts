import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  Department,
  DepartmentDetail,
  CreateDepartmentDto,
  UpdateDepartmentDto,
} from '@/types/faculty.types';


export const departmentsApi = {
  
  async getAll(facultyId?: number): Promise<Department[]> {
    const url = facultyId ? `/departments?facultyId=${facultyId}` : '/departments';
    const { data } = await apiClient.get<ApiResponse<Department[]>>(url);
    return data.data || [];
  },

  
  async getById(id: number): Promise<DepartmentDetail> {
    const { data } = await apiClient.get<ApiResponse<DepartmentDetail>>(`/departments/${id}`);
    return data.data!;
  },

  
  async create(dto: CreateDepartmentDto): Promise<Department> {
    const { data } = await apiClient.post<ApiResponse<Department>>('/departments', dto);
    return data.data!;
  },

  
  async update(id: number, dto: UpdateDepartmentDto): Promise<Department> {
    const { data } = await apiClient.put<ApiResponse<Department>>(`/departments/${id}`, dto);
    return data.data!;
  },

  
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/departments/${id}`);
  },
};

export default departmentsApi;

