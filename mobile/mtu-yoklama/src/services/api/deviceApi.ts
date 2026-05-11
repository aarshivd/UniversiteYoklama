import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  StudentDevice,
  DeviceChangeRequest,
  DeviceChangeQuota,
} from '@/types/device.types';

export interface CreateDeviceChangeRequestDto {
  newDeviceFingerprint?: string;
  newDeviceName?: string;
  reason: string;
}

export const deviceApi = {
  /** GET /api/devices/my-device */
  async getMyDevice(): Promise<StudentDevice | null> {
    try {
      const { data } = await apiClient.get<ApiResponse<StudentDevice>>('/devices/my-device');
      return data.data ?? null;
    } catch (err: unknown) {
      if ((err as { response?: { status?: number } })?.response?.status === 404) return null;
      throw err;
    }
  },

  /** POST /api/devices/requests */
  async createRequest(dto: CreateDeviceChangeRequestDto): Promise<DeviceChangeRequest> {
    const { data } = await apiClient.post<ApiResponse<DeviceChangeRequest>>(
      '/devices/requests',
      dto,
    );
    return data.data!;
  },

  /** GET /api/devices/requests/pending */
  async getPendingRequest(): Promise<DeviceChangeRequest | null> {
    try {
      const { data } = await apiClient.get<ApiResponse<DeviceChangeRequest>>(
        '/devices/requests/pending',
      );
      return data.data ?? null;
    } catch (err: unknown) {
      if ((err as { response?: { status?: number } })?.response?.status === 404) return null;
      throw err;
    }
  },

  /** GET /api/devices/requests/my */
  async getMyRequests(page = 1, pageSize = 20): Promise<DeviceChangeRequest[]> {
    const { data } = await apiClient.get<ApiResponse<DeviceChangeRequest[]>>(
      '/devices/requests/my',
      { params: { page, pageSize } },
    );
    return data.data ?? [];
  },

  /** POST /api/devices/requests/{id}/cancel */
  async cancelRequest(id: number): Promise<void> {
    await apiClient.post(`/devices/requests/${id}/cancel`);
  },

  /** GET /api/devices/requests/quota */
  async getQuota(): Promise<DeviceChangeQuota> {
    const { data } = await apiClient.get<ApiResponse<DeviceChangeQuota>>(
      '/devices/requests/quota',
    );
    return data.data!;
  },
};

export default deviceApi;
