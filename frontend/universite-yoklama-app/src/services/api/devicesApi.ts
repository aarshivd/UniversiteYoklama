import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  CreateDeviceChangeRequestDto,
  DeviceChangeRequest,
  DeviceChangeRequestList,
  ApproveDeviceChangeDto,
  RejectDeviceChangeDto,
  StudentDevice,
  StudentDeviceList,
  DeactivateDeviceDto,
  DeviceStats,
  DepartmentDeviceStats,
  DeviceAuditLog,
  DeviceAuditLogFilter,
  DeviceChangeQuota,
  DeviceChangeRequestStatus,
  StudentDeviceOverviewList,
} from '@/types/device.types';

// ═══════════════════════════════════════════════════════════════════════════════
// DEVICES API - /api/devices & /api/admin/devices endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const devicesApi = {
  // ─────────────────────────────────────────────────────────────────────────────
  // STUDENT ENDPOINTS (/api/devices)
  // ─────────────────────────────────────────────────────────────────────────────

  student: {
    /**
     * Aktif cihaz bilgisini getir (Student)
     * GET /api/devices/my-device
     */
    async getMyDevice(): Promise<StudentDevice | null> {
      try {
        const { data } = await apiClient.get<ApiResponse<StudentDevice>>('/devices/my-device');
        return data.data || null;
      } catch {
        return null;
      }
    },

    /**
     * Cihaz değişiklik talebi oluştur (Student)
     * POST /api/devices/requests
     */
    async createChangeRequest(dto: CreateDeviceChangeRequestDto): Promise<DeviceChangeRequest> {
      const { data } = await apiClient.post<ApiResponse<DeviceChangeRequest>>(
        '/devices/requests',
        dto
      );
      return data.data!;
    },

    /**
     * Bekleyen talep getir (Student)
     * GET /api/devices/requests/pending
     */
    async getPendingRequest(): Promise<DeviceChangeRequest | null> {
      try {
        const { data } = await apiClient.get<ApiResponse<DeviceChangeRequest>>(
          '/devices/requests/pending'
        );
        return data.data || null;
      } catch {
        return null;
      }
    },

    /**
     * Tüm taleplerim (Student)
     * GET /api/devices/requests/my
     */
    async getMyRequests(): Promise<DeviceChangeRequest[]> {
      const { data } = await apiClient.get<ApiResponse<DeviceChangeRequest[]>>(
        '/devices/requests/my'
      );
      return data.data || [];
    },

    /**
     * Talebi iptal et (Student)
     * POST /api/devices/requests/{id}/cancel
     */
    async cancelRequest(requestId: number): Promise<void> {
      await apiClient.post(`/devices/requests/${requestId}/cancel`);
    },

    /**
     * Aylık kota bilgisi (Student)
     * GET /api/devices/requests/quota
     */
    async getQuota(): Promise<DeviceChangeQuota> {
      const { data } = await apiClient.get<ApiResponse<DeviceChangeQuota>>(
        '/devices/requests/quota'
      );
      return data.data!;
    },
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // ADMIN ENDPOINTS (/api/admin/devices)
  // ─────────────────────────────────────────────────────────────────────────────

  admin: {
    /**
     * Cihaz değişiklik taleplerini getir (Admin)
     * GET /api/admin/devices/requests
     */
    async getRequests(
      status?: DeviceChangeRequestStatus,
      page?: number,
      pageSize?: number
    ): Promise<DeviceChangeRequestList> {
      const params = new URLSearchParams();
      if (status) params.append('status', status);
      if (page) params.append('page', page.toString());
      if (pageSize) params.append('pageSize', pageSize.toString());

      const url = params.toString()
        ? `/admin/devices/requests?${params.toString()}`
        : '/admin/devices/requests';

      const { data } = await apiClient.get<ApiResponse<DeviceChangeRequestList>>(url);
      return data.data!;
    },

    /**
     * Talep detayı getir (Admin)
     * GET /api/admin/devices/requests/{requestId}
     */
    async getRequestById(requestId: number): Promise<DeviceChangeRequest> {
      const { data } = await apiClient.get<ApiResponse<DeviceChangeRequest>>(
        `/admin/devices/requests/${requestId}`
      );
      return data.data!;
    },

    /**
     * Talebi onayla (Admin)
     * POST /api/admin/devices/requests/{requestId}/approve
     */
    async approveRequest(requestId: number, dto?: ApproveDeviceChangeDto): Promise<void> {
      await apiClient.post(`/admin/devices/requests/${requestId}/approve`, dto || {});
    },

    /**
     * Talebi reddet (Admin)
     * POST /api/admin/devices/requests/{requestId}/reject
     */
    async rejectRequest(requestId: number, dto: RejectDeviceChangeDto): Promise<void> {
      await apiClient.post(`/admin/devices/requests/${requestId}/reject`, dto);
    },

    /**
     * Öğrenci cihazlarını getir (Admin)
     * GET /api/admin/devices/students/{studentId}/devices
     */
    async getStudentDevices(studentId: number): Promise<StudentDeviceList> {
      const { data } = await apiClient.get<ApiResponse<StudentDeviceList>>(
        `/admin/devices/students/${studentId}/devices`
      );
      return data.data!;
    },

    /**
     * Cihazı deaktive et (Admin)
     * POST /api/admin/devices/students/{studentId}/devices/{deviceId}/deactivate
     */
    async deactivateDevice(
      studentId: number,
      deviceId: number,
      dto: DeactivateDeviceDto
    ): Promise<void> {
      await apiClient.post(
        `/admin/devices/students/${studentId}/devices/${deviceId}/deactivate`,
        dto
      );
    },

    /**
     * Cihaz istatistikleri (Admin)
     * GET /api/admin/devices/stats
     */
    async getStats(): Promise<DeviceStats> {
      const { data } = await apiClient.get<ApiResponse<DeviceStats>>('/admin/devices/stats');
      return data.data!;
    },

    /**
     * Bölüm bazlı cihaz istatistikleri (SuperAdmin+)
     * GET /api/admin/devices/stats/departments
     */
    async getDepartmentStats(): Promise<DepartmentDeviceStats[]> {
      const { data } = await apiClient.get<ApiResponse<DepartmentDeviceStats[]>>(
        '/admin/devices/stats/departments'
      );
      return data.data || [];
    },

    /**
     * Öğrenci cihaz özet listesi (Admin)
     * GET /api/admin/devices/students
     */
    async getStudentsOverview(params?: {
      search?: string;
      hasDevice?: boolean;
      departmentId?: number;
      page?: number;
      pageSize?: number;
    }): Promise<StudentDeviceOverviewList> {
      const urlParams = new URLSearchParams();
      if (params?.search) urlParams.append('search', params.search);
      if (params?.hasDevice !== undefined) urlParams.append('hasDevice', params.hasDevice.toString());
      if (params?.departmentId) urlParams.append('departmentId', params.departmentId.toString());
      if (params?.page) urlParams.append('page', params.page.toString());
      if (params?.pageSize) urlParams.append('pageSize', params.pageSize.toString());

      const url = urlParams.toString()
        ? `/admin/devices/students?${urlParams.toString()}`
        : '/admin/devices/students';

      const { data } = await apiClient.get<ApiResponse<StudentDeviceOverviewList>>(url);
      return data.data!;
    },

    /**
     * Öğrenci WebAuthn credential sıfırlama (Admin)
     * POST /api/admin/devices/students/{studentId}/reset-credential
     */
    async resetCredential(studentId: number, reason?: string): Promise<void> {
      await apiClient.post(`/admin/devices/students/${studentId}/reset-credential`, { reason });
    },

    /**
     * Cihaz audit logları (Admin)
     * GET /api/admin/devices/audit-logs
     */
    async getAuditLogs(filter?: DeviceAuditLogFilter): Promise<DeviceAuditLog[]> {
      const params = new URLSearchParams();
      if (filter?.userId) params.append('userId', filter.userId.toString());
      if (filter?.departmentId) params.append('departmentId', filter.departmentId.toString());
      if (filter?.facultyId) params.append('facultyId', filter.facultyId.toString());
      if (filter?.action) params.append('action', filter.action);
      if (filter?.startDate) params.append('startDate', filter.startDate);
      if (filter?.endDate) params.append('endDate', filter.endDate);
      if (filter?.isSuccess !== undefined) params.append('isSuccess', filter.isSuccess.toString());
      if (filter?.searchTerm) params.append('searchTerm', filter.searchTerm);
      if (filter?.page) params.append('page', filter.page.toString());
      if (filter?.pageSize) params.append('pageSize', filter.pageSize.toString());

      const url = params.toString()
        ? `/admin/devices/audit-logs?${params.toString()}`
        : '/admin/devices/audit-logs';

      const { data } = await apiClient.get<ApiResponse<DeviceAuditLog[]>>(url);
      return data.data || [];
    },
  },
};

export default devicesApi;
