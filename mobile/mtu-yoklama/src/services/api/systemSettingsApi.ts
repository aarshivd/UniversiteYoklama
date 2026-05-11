import apiClient from './apiClient';

export interface CurrentTimezoneInfo {
  ianaId: string;
  windowsId: string;
  offsetHours: number;
  offsetString: string; // e.g. "+03:00"
}

export async function getCurrentTimezone(): Promise<CurrentTimezoneInfo> {
  const { data } = await apiClient.get<{ data: CurrentTimezoneInfo }>(
    '/system-settings/current-timezone'
  );
  return data.data;
}

export async function getPublicFlags(): Promise<Record<string, boolean>> {
  const { data } = await apiClient.get<{ data: Record<string, boolean> }>(
    '/system-settings/public-flags'
  );
  return data.data ?? {};
}
