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
  StudentDeviceGroupList,
  MyDevice,
  BackupCodeStatus,
  BackupCodeGenerate,
  BackupCodeVerifyResponse,
  PushRegisterDto,
} from '@/types/device.types';


export const devicesApi = {

  student: {
    
    async getMyDevice(): Promise<StudentDevice | null> {
      try {
        const { data } = await apiClient.get<ApiResponse<StudentDevice>>('/devices/my-device');
        return data.data || null;
      } catch {
        return null;
      }
    },

    
    async getMyDevices(): Promise<MyDevice[]> {
      const { data } = await apiClient.get<ApiResponse<MyDevice[]>>('/devices/my-devices');
      return data.data || [];
    },

    
    async deactivateMyDevice(source: 'student' | 'webauthn', id: number): Promise<void> {
      await apiClient.delete(`/devices/my-devices/${source}/${id}`);
    },

    
    async getBackupCodesStatus(): Promise<BackupCodeStatus> {
      const { data } = await apiClient.get<ApiResponse<BackupCodeStatus>>('/backupcodes/status');
      return data.data!;
    },

    
    async generateBackupCodes(): Promise<BackupCodeGenerate> {
      const { data } = await apiClient.post<ApiResponse<BackupCodeGenerate>>('/backupcodes/generate');
      return data.data!;
    },

    
    async verifyBackupCode(code: string): Promise<BackupCodeVerifyResponse> {
      const { data } = await apiClient.post<ApiResponse<BackupCodeVerifyResponse>>('/backupcodes/verify', { code });
      return data.data!;
    },

    
    async registerPushToken(dto: PushRegisterDto): Promise<void> {
      await apiClient.post('/pushdevices/register', dto);
    },

    
    async unregisterPushToken(token: string): Promise<void> {
      await apiClient.delete(`/pushdevices/${encodeURIComponent(token)}`);
    },

    
    async createChangeRequest(dto: CreateDeviceChangeRequestDto): Promise<DeviceChangeRequest> {
      const { data } = await apiClient.post<ApiResponse<DeviceChangeRequest>>(
        '/devices/requests',
        dto
      );
      return data.data!;
    },

    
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

    
    async getMyRequests(): Promise<DeviceChangeRequest[]> {
      const { data } = await apiClient.get<ApiResponse<DeviceChangeRequest[]>>(
        '/devices/requests/my'
      );
      return data.data || [];
    },

    
    async cancelRequest(requestId: number): Promise<void> {
      await apiClient.post(`/devices/requests/${requestId}/cancel`);
    },

    
    async getQuota(): Promise<DeviceChangeQuota> {
      const { data } = await apiClient.get<ApiResponse<DeviceChangeQuota>>(
        '/devices/requests/quota'
      );
      return data.data!;
    },
  },


  admin: {
    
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

    
    async getRequestById(requestId: number): Promise<DeviceChangeRequest> {
      const { data } = await apiClient.get<ApiResponse<DeviceChangeRequest>>(
        `/admin/devices/requests/${requestId}`
      );
      return data.data!;
    },

    
    async approveRequest(requestId: number, dto?: ApproveDeviceChangeDto): Promise<void> {
      await apiClient.post(`/admin/devices/requests/${requestId}/approve`, dto || {});
    },

    
    async rejectRequest(requestId: number, dto: RejectDeviceChangeDto): Promise<void> {
      await apiClient.post(`/admin/devices/requests/${requestId}/reject`, dto);
    },

    
    async getStudentDevices(studentId: number): Promise<StudentDeviceList> {
      const { data } = await apiClient.get<ApiResponse<StudentDeviceList>>(
        `/admin/devices/students/${studentId}/devices`
      );
      return data.data!;
    },

    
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

    
    async getStats(): Promise<DeviceStats> {
      const { data } = await apiClient.get<ApiResponse<DeviceStats>>('/admin/devices/stats');
      return data.data!;
    },

    
    async getDepartmentStats(): Promise<DepartmentDeviceStats[]> {
      const { data } = await apiClient.get<ApiResponse<DepartmentDeviceStats[]>>(
        '/admin/devices/stats/departments'
      );
      return data.data || [];
    },

    
    async getStudentsOverview(params?: {
      search?: string;
      hasDevice?: boolean;
      departmentId?: number;
      page?: number;
      pageSize?: number;
    }): Promise<StudentDeviceGroupList> {
      const urlParams = new URLSearchParams();
      if (params?.search) urlParams.append('search', params.search);
      if (params?.hasDevice !== undefined) urlParams.append('hasDevice', params.hasDevice.toString());
      if (params?.departmentId) urlParams.append('departmentId', params.departmentId.toString());
      if (params?.page) urlParams.append('page', params.page.toString());
      if (params?.pageSize) urlParams.append('pageSize', params.pageSize.toString());

      const url = urlParams.toString()
        ? `/admin/devices/students?${urlParams.toString()}`
        : '/admin/devices/students';

      const { data } = await apiClient.get<ApiResponse<StudentDeviceGroupList>>(url);
      return data.data!;
    },

    
    async resetCredential(studentId: number, reason?: string): Promise<void> {
      await apiClient.post(`/admin/devices/students/${studentId}/reset-credential`, { reason });
    },

    
    async resetAllDevices(studentId: number, reason?: string): Promise<{ deactivatedCount: number }> {
      const { data } = await apiClient.post<ApiResponse<{ deactivatedCount: number; allDevicesReset: boolean }>>(
        `/admin/devices/students/${studentId}/reset`,
        { reason },
      );
      return { deactivatedCount: data.data?.deactivatedCount ?? 0 };
    },

    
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

