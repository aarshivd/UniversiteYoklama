import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

// ============================================================================
// TYPES
// ============================================================================

export interface BackendNotification {
  id: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  actionUrl?: string;
}

export interface UnreadCountResponse {
  count: number;
}

// ============================================================================
// API ENDPOINTS
// ============================================================================

const ENDPOINTS = {
  GET_ALL: '/notifications',
  GET_UNREAD_COUNT: '/notifications/unread-count',
  MARK_AS_READ: (id: number) => `/notifications/${id}/read`,
  MARK_ALL_AS_READ: '/notifications/read-all',
  DELETE: (id: number) => `/notifications/${id}`,
  DELETE_ALL: '/notifications',
};

// ============================================================================
// API SERVICE
// ============================================================================

export const notificationsApi = {
  getAll: async (page = 1, pageSize = 20): Promise<BackendNotification[]> => {
    const { data } = await apiClient.get<ApiResponse<BackendNotification[]>>(
      ENDPOINTS.GET_ALL,
      { params: { page, pageSize } }
    );
    return data.data ?? [];
  },

  getUnreadCount: async (): Promise<number> => {
    const { data } = await apiClient.get<ApiResponse<UnreadCountResponse>>(
      ENDPOINTS.GET_UNREAD_COUNT
    );
    return data.data?.count ?? 0;
  },

  markAsRead: async (id: number): Promise<void> => {
    await apiClient.put(ENDPOINTS.MARK_AS_READ(id));
  },

  markAllAsRead: async (): Promise<void> => {
    await apiClient.put(ENDPOINTS.MARK_ALL_AS_READ);
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(ENDPOINTS.DELETE(id));
  },

  deleteAll: async (): Promise<void> => {
    await apiClient.delete(ENDPOINTS.DELETE_ALL);
  },
};

export default notificationsApi;
