import apiClient from './apiClient';

export type HealthStatus = 'Healthy' | 'Degraded' | 'Unhealthy';

export interface HealthEntry {
  status: HealthStatus;
  description?: string;
  durationMs: number;
  tags: string[];
}

export interface HealthSummary {
  status: HealthStatus;
  totalDurationMs: number;
  entries: Record<string, HealthEntry>;
}

export interface DetailedHealthLegacy {
  status: HealthStatus;
  timestamp: string;
  version: string;
  environment: string;
  database: string;
  error?: string;
  stats?: { totalUsers: number; activeSessions: number; todayAttendanceRecords: number };
  memory?: { workingSetMB: number; privateMemoryMB: number };
  uptime?: string;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5048/api';
const ROOT_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');

export const healthApi = {
  async getLive(): Promise<HealthSummary> {
    const { data } = await apiClient.get<HealthSummary>('/health/live', {
      baseURL: ROOT_BASE_URL,
    });
    return data;
  },

  async getReady(): Promise<HealthSummary> {
    const { data } = await apiClient.get<HealthSummary>('/health/ready', {
      baseURL: ROOT_BASE_URL,
    });
    return data;
  },

  async getDetailed(): Promise<DetailedHealthLegacy> {
    const { data } = await apiClient.get<DetailedHealthLegacy>('/health/detailed', {
      baseURL: ROOT_BASE_URL,
    });
    return data;
  },
};

export default healthApi;
