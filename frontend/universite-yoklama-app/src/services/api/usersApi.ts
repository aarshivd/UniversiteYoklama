import apiClient from './apiClient';
import type { ApiResponse, PaginatedResponse } from '@/types/api.types';
import type {
  UserListItem,
  UpdateUserDto,
  Teacher,
  Student,
  Admin,
  UserFilter,
} from '@/types/user.types';


export interface AdminCreateUserDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  userType: 'Student' | 'Teacher';
  studentNumber?: string;
}

export const usersApi = {
  
  async create(dto: AdminCreateUserDto): Promise<UserListItem> {
    const { data } = await apiClient.post<ApiResponse<UserListItem>>('/users/create', dto);
    return data.data!;
  },

  
  async getAll(filter?: UserFilter): Promise<UserListItem[]> {
    const params = new URLSearchParams();
    if (filter?.userType) params.append('userType', filter.userType);
    if (filter?.departmentId) params.append('departmentId', filter.departmentId.toString());
    if (filter?.facultyId) params.append('facultyId', filter.facultyId.toString());
    if (filter?.isActive !== undefined) params.append('isActive', filter.isActive.toString());
    if (filter?.search) params.append('search', filter.search);

    const url = params.toString() ? `/users?${params.toString()}` : '/users';
    const { data } = await apiClient.get<ApiResponse<UserListItem[]>>(url);
    return data.data || [];
  },

  
  async getTeachers(params?: { page?: number; pageSize?: number; search?: string }): Promise<PaginatedResponse<Teacher>> {
    const { data } = await apiClient.get<ApiResponse<PaginatedResponse<Teacher>>>('/users/teachers', { params });
    return data.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 };
  },

  
  async getStudents(params?: { page?: number; pageSize?: number; search?: string }): Promise<PaginatedResponse<Student>> {
    const { data } = await apiClient.get<ApiResponse<PaginatedResponse<Student>>>('/users/students', { params });
    return data.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 };
  },

  
  async getAdmins(): Promise<Admin[]> {
    const { data } = await apiClient.get<ApiResponse<Admin[]>>('/users/admins');
    return data.data || [];
  },

  
  async getByDepartment(departmentId: number): Promise<UserListItem[]> {
    const { data } = await apiClient.get<ApiResponse<UserListItem[]>>(
      `/users/department/${departmentId}`
    );
    return data.data || [];
  },

  
  async update(id: number, dto: UpdateUserDto): Promise<UserListItem> {
    const { data } = await apiClient.put<ApiResponse<UserListItem>>(`/users/${id}`, dto);
    return data.data!;
  },

  
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/users/${id}`);
  },

  
  async downloadMyData(format: 'json' | 'pdf' = 'json'): Promise<Blob> {
    const { data } = await apiClient.get(`/data-export/my-data?format=${format}`, {
      responseType: 'blob',
    });
    return data;
  },
};

export default usersApi;

