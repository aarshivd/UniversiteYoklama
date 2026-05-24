import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

export interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  titleKey?: string | null;
  messageKey?: string | null;
  messageParamsJson?: string | null;
  isRead: boolean;
  createdAt: string;
  actionUrl?: string;
}

export const notificationsApi = {
  async list(): Promise<Notification[]> {
    const { data } = await apiClient.get<ApiResponse<Notification[]>>('/notifications');
    return data.data || [];
  },

  async getUnreadCount(): Promise<number> {
    const { data } = await apiClient.get<ApiResponse<{ count: number }>>('/notifications/unread-count');
    return data.data?.count ?? 0;
  },

  async markRead(id: number): Promise<void> {
    await apiClient.put(`/notifications/${id}/read`);
  },

  async markAllRead(): Promise<void> {
    await apiClient.put('/notifications/read-all');
  },

  async deleteOne(id: number): Promise<void> {
    await apiClient.delete(`/notifications/${id}`);
  },

  async deleteAll(): Promise<void> {
    await apiClient.delete('/notifications');
  },
};

export default notificationsApi;
