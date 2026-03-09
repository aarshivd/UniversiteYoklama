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

// ═══════════════════════════════════════════════════════════════════════════════
// EXCUSES API - /api/excuses endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const excusesApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // STUDENT ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Mazeret bildirilebilir oturumları getir (Student)
   * GET /api/excuses/excusable-sessions
   */
  async getExcusableSessions(): Promise<ExcusableAttendance[]> {
    const { data } = await apiClient.get<ApiResponse<ExcusableAttendance[]>>(
      '/excuses/excusable-sessions'
    );
    return data.data || [];
  },

  /**
   * Mazeret oluştur (Student)
   * POST /api/excuses
   */
  async create(dto: CreateExcuseDto): Promise<Excuse> {
    const { data } = await apiClient.post<ApiResponse<Excuse>>('/excuses', dto);
    return data.data!;
  },

  /**
   * Kendi mazeretlerimi getir (Student)
   * GET /api/excuses/my-excuses
   */
  async getMyExcuses(): Promise<Excuse[]> {
    const { data } = await apiClient.get<ApiResponse<Excuse[]>>('/excuses/my-excuses');
    return data.data || [];
  },

  /**
   * Mazeret detayı getir (Student)
   * GET /api/excuses/{excuseId}/detail
   */
  async getDetail(excuseId: number): Promise<Excuse> {
    const { data } = await apiClient.get<ApiResponse<Excuse>>(`/excuses/${excuseId}/detail`);
    return data.data!;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // TEACHER ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Öğretmenin derslerindeki mazeretleri getir (Teacher)
   * GET /api/excuses/by-teacher
   * Fallback: getPending() kullanılır
   */
  async getByTeacher(): Promise<Excuse[]> {
    try {
      const { data } = await apiClient.get<ApiResponse<Excuse[]>>('/excuses/by-teacher');
      return data.data || [];
    } catch {
      // Backend endpoint yoksa pending mazeretleri getir
      const result = await this.getPending();
      return result.items;
    }
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // ADMIN ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Tüm mazeretleri getir (Admin) — sayfalı
   * GET /api/excuses?page=1&pageSize=20&status=...
   */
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

  /**
   * Bekleyen mazeretleri getir (Admin) — sayfalı
   * GET /api/excuses/pending?page=1&pageSize=20
   */
  async getPending(page = 1, pageSize = 20): Promise<PaginatedResponse<Excuse>> {
    const { data } = await apiClient.get<ApiResponse<PaginatedResponse<Excuse>>>(
      `/excuses/pending?page=${page}&pageSize=${pageSize}`
    );
    return data.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 };
  },

  /**
   * Mazeret özeti getir (Admin)
   * GET /api/excuses/summary
   */
  async getSummary(): Promise<ExcuseSummary> {
    const { data } = await apiClient.get<ApiResponse<ExcuseSummary>>('/excuses/summary');
    return data.data!;
  },

  /**
   * Mazeret değerlendir (Admin)
   * PUT /api/excuses/{excuseId}/review
   */
  async review(excuseId: number, dto: ReviewExcuseDto): Promise<Excuse> {
    const { data } = await apiClient.put<ApiResponse<Excuse>>(
      `/excuses/${excuseId}/review`,
      dto
    );
    return data.data!;
  },

  /**
   * Toplu mazeret onaylama (Admin)
   * POST /api/excuses/bulk-approve
   */
  async bulkApprove(excuseIds: number[]): Promise<void> {
    await apiClient.post('/excuses/bulk-approve', { excuseIds });
  },

  /**
   * Toplu mazeret reddetme (Admin)
   * POST /api/excuses/bulk-reject
   */
  async bulkReject(excuseIds: number[], rejectionReason?: string): Promise<void> {
    await apiClient.post('/excuses/bulk-reject', { excuseIds, rejectionReason });
  },
};

export default excusesApi;
