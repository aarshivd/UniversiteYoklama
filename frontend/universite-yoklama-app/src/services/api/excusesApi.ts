import apiClient from './apiClient';
import type { ApiResponse, PaginatedResponse } from '@/types/api.types';
import type {
  CreateExcuseDto,
  ReviewExcuseDto,
  Excuse,
  ExcusableAttendance,
  ExcuseSummary,
  ExcuseFilter,
} from '@/types/excuse.types';


export const excusesApi = {

  
  async getExcusableSessions(): Promise<ExcusableAttendance[]> {
    const { data } = await apiClient.get<ApiResponse<ExcusableAttendance[]>>(
      '/excuses/excusable-sessions'
    );
    return data.data || [];
  },

  
  async create(dto: CreateExcuseDto): Promise<Excuse> {
    const { data } = await apiClient.post<ApiResponse<Excuse>>('/excuses', dto);
    return data.data!;
  },

  
  async getMyExcuses(semesterId?: number): Promise<Excuse[]> {
    const params = new URLSearchParams();
    if (semesterId) params.append('semesterId', semesterId.toString());

    const { data } = await apiClient.get<ApiResponse<Excuse[]>>(`/excuses/my-excuses?${params.toString()}`);
    return data.data || [];
  },

  
  async getDetail(excuseId: number): Promise<Excuse> {
    const { data } = await apiClient.get<ApiResponse<Excuse>>(`/excuses/${excuseId}/detail`);
    return data.data!;
  },


  
  async getByTeacher(): Promise<Excuse[]> {
    try {
      const { data } = await apiClient.get<ApiResponse<Excuse[]>>('/excuses/by-teacher');
      return data.data || [];
    } catch {
      const result = await this.getPending();
      return result.items;
    }
  },


  
  async getAll(filter?: ExcuseFilter & { page?: number; pageSize?: number }): Promise<PaginatedResponse<Excuse>> {
    const params = new URLSearchParams();
    if (filter?.status) params.append('status', filter.status);
    if (filter?.courseId) params.append('courseId', filter.courseId.toString());
    if (filter?.studentId) params.append('studentId', filter.studentId.toString());
    if (filter?.startDate) params.append('startDate', filter.startDate);
    if (filter?.endDate) params.append('endDate', filter.endDate);
    if (filter?.page) params.append('page', filter.page.toString());
    if (filter?.pageSize) params.append('pageSize', filter.pageSize.toString());

    const url = params.toString() ? `/excuses?${params.toString()}` : '/excuses';
    const { data } = await apiClient.get<ApiResponse<Excuse[]>>(url);
    const items = data.data ?? [];
    return { items, totalCount: items.length, page: 1, pageSize: items.length || 20, totalPages: 1 };
  },

  
  async getPending(page = 1, pageSize = 20): Promise<PaginatedResponse<Excuse>> {
    const { data } = await apiClient.get<ApiResponse<PaginatedResponse<Excuse>>>(
      `/excuses/pending?page=${page}&pageSize=${pageSize}`
    );
    return data.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 };
  },

  
  async getSummary(): Promise<ExcuseSummary> {
    const { data } = await apiClient.get<ApiResponse<ExcuseSummary>>('/excuses/summary');
    return data.data!;
  },

  
  async review(excuseId: number, dto: ReviewExcuseDto): Promise<Excuse> {
    const { data } = await apiClient.put<ApiResponse<Excuse>>(
      `/excuses/${excuseId}/review`,
      dto
    );
    return data.data!;
  },

  
  async bulkApprove(excuseIds: number[]): Promise<void> {
    await apiClient.post('/excuses/bulk-approve', { excuseIds });
  },

  
  async bulkReject(excuseIds: number[], rejectionReason?: string): Promise<void> {
    await apiClient.post('/excuses/bulk-reject', { excuseIds, rejectionReason });
  },


  async getPendingForTeacher(page = 1, pageSize = 20): Promise<PaginatedResponse<Excuse>> {
    const { data } = await apiClient.get<ApiResponse<PaginatedResponse<Excuse>>>(
      `/excuses/teacher/pending?page=${page}&pageSize=${pageSize}`
    );
    return data.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 };
  },


  async reviewByTeacher(excuseId: number, dto: ReviewExcuseDto): Promise<Excuse> {
    const { data } = await apiClient.put<ApiResponse<Excuse>>(
      `/excuses/teacher/${excuseId}/review`,
      dto
    );
    return data.data!;
  },
};

export default excusesApi;

