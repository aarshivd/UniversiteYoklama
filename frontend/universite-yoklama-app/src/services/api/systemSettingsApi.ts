import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

export interface TimezoneOption {
  id: string;
  displayName: string;
  offset: string;
  offsetHours: number;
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

  async getTimezones(): Promise<TimezoneOption[]> {
    const { data } = await apiClient.get<ApiResponse<TimezoneOption[]>>(
      '/system-settings/timezones'
    );
    return data.data!;
  },
};
