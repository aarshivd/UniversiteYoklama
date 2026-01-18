import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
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
      return this.getPending();
    }
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // ADMIN ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Tüm mazeretleri getir (Admin)
   * GET /api/excuses
   */
  async getAll(filter?: ExcuseFilter): Promise<Excuse[]> {
    const params = new URLSearchParams();
    if (filter?.status) params.append('status', filter.status);
    if (filter?.courseId) params.append('courseId', filter.courseId.toString());
    if (filter?.studentId) params.append('studentId', filter.studentId.toString());
    if (filter?.startDate) params.append('startDate', filter.startDate);
    if (filter?.endDate) params.append('endDate', filter.endDate);

    const url = params.toString() ? `/excuses?${params.toString()}` : '/excuses';
    const { data } = await apiClient.get<ApiResponse<Excuse[]>>(url);
    return data.data || [];
  },

  /**
   * Bekleyen mazeretleri getir (Admin)
   * GET /api/excuses/pending
   */
  async getPending(): Promise<Excuse[]> {
    const { data } = await apiClient.get<ApiResponse<Excuse[]>>('/excuses/pending');
    return data.data || [];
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
