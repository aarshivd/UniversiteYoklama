import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type { DeviceAuditLog } from '@/types/device.types';
import type { AuditLogSummary } from '@/pages/admin/AuditLogs/types';

// ═══════════════════════════════════════════════════════════════════════════════
// AUDIT LOGS API - /api/admin/audit-logs endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export interface AuditLogApiFilter {
  userId?: number;
  departmentId?: number;
  facultyId?: number;
  action?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  isSuccess?: boolean;
  searchTerm?: string;
  page?: number;
  pageSize?: number;
}

interface AuditLogListResponse {
  logs: DeviceAuditLog[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export const auditLogsApi = {
  /**
   * Tüm audit loglarını getir (paginated, filtered)
   * GET /api/admin/audit-logs
   */
  async getLogs(filter: AuditLogApiFilter): Promise<AuditLogListResponse> {
    const params: Record<string, string | number | boolean> = {};

    if (filter.userId) params.userId = filter.userId;
    if (filter.departmentId) params.departmentId = filter.departmentId;
    if (filter.facultyId) params.facultyId = filter.facultyId;
    if (filter.action) params.action = filter.action;
    if (filter.category) params.category = filter.category;
    if (filter.startDate) params.startDate = filter.startDate;
    if (filter.endDate) params.endDate = filter.endDate;
    if (filter.isSuccess !== undefined) params.isSuccess = filter.isSuccess;
    if (filter.searchTerm) params.searchTerm = filter.searchTerm;
    if (filter.page) params.page = filter.page;
    if (filter.pageSize) params.pageSize = filter.pageSize;

    const { data } = await apiClient.get<ApiResponse<AuditLogListResponse>>('/admin/audit-logs', { params });
    return data.data!;
  },

  /**
   * Audit log özet istatistikleri
   * GET /api/admin/audit-logs/summary
   */
  async getSummary(startDate?: string, endDate?: string): Promise<AuditLogSummary> {
    const params: Record<string, string> = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;

    const { data } = await apiClient.get<ApiResponse<AuditLogSummary>>('/admin/audit-logs/summary', { params });
    return data.data!;
  },
};
