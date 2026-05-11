import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

export interface TimezoneOption {
  id: string;
  displayName: string;
  offset: string;
  offsetHours: number;
}

export interface CurrentTimezoneInfo {
  ianaId: string;
  windowsId: string;
  offsetHours: number;
  offsetString: string;
}

export const systemSettingsApi = {
  async getSettings(): Promise<Record<string, string>> {
    const { data } = await apiClient.get<ApiResponse<Record<string, string>>>(
      '/system-settings'
    );
    return data.data!;
  },

  async getSetting(key: string): Promise<string> {
    const { data } = await apiClient.get<ApiResponse<string>>(
      `/system-settings/${key}`
    );
    return data.data!;
  },

  async updateSettings(settings: Record<string, string>): Promise<void> {
    await apiClient.put('/system-settings', settings);
  },

  async getCurrentTimezone(): Promise<CurrentTimezoneInfo> {
    const { data } = await apiClient.get<ApiResponse<CurrentTimezoneInfo>>(
      '/system-settings/current-timezone'
    );
    return data.data!;
  },

  async getTimezones(): Promise<TimezoneOption[]> {
    const { data } = await apiClient.get<ApiResponse<TimezoneOption[]>>(
      '/system-settings/timezones'
    );
    return data.data!;
  },

  async getPublicFlags(): Promise<Record<string, boolean>> {
    const { data } = await apiClient.get<ApiResponse<Record<string, boolean>>>(
      '/system-settings/public-flags'
    );
    return data.data ?? {};
  },
};

