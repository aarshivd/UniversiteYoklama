import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  Department,
  DepartmentDetail,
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
};

export default departmentsApi;
