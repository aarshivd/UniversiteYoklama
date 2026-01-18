/**
 * Notifications API Service
 *
 * Placeholder for future backend integration.
 * Currently returns empty/default values since backend doesn't support notifications yet.
 *
 * When backend is ready, implement these methods to:
 * - Fetch notifications from server
 * - Sync read status with server
 * - Support real-time notifications via SignalR/WebSocket
 */

import type { Notification } from '@/contexts/NotificationContext';

// ============================================================================
// API ENDPOINTS (for future use)
// ============================================================================

// const ENDPOINTS = {
//   GET_ALL: '/api/notifications',
//   GET_UNREAD_COUNT: '/api/notifications/unread-count',
//   MARK_AS_READ: (id: string) => `/api/notifications/${id}/read`,
//   MARK_ALL_AS_READ: '/api/notifications/read-all',
//   DELETE: (id: string) => `/api/notifications/${id}`,
//   DELETE_ALL: '/api/notifications',
// };

// ============================================================================
// API SERVICE
// ============================================================================

export const notificationsApi = {
  /**
   * Get all notifications for the current user
   * TODO: Implement when backend ready
   */
  getAll: async (): Promise<Notification[]> => {
    // When backend is ready:
    // const response = await apiClient.get<Notification[]>(ENDPOINTS.GET_ALL);
    // return response.data;
    return [];
  },

  /**
   * Get unread notification count
   * TODO: Implement when backend ready
   */
  getUnreadCount: async (): Promise<number> => {
    // When backend is ready:
    // const response = await apiClient.get<{ count: number }>(ENDPOINTS.GET_UNREAD_COUNT);
    // return response.data.count;
    return 0;
  },

  /**
   * Mark a notification as read
   * TODO: Implement when backend ready
   */
  markAsRead: async (_id: string): Promise<void> => {
    // When backend is ready:
    // await apiClient.put(ENDPOINTS.MARK_AS_READ(id));
  },

  /**
   * Mark all notifications as read
   * TODO: Implement when backend ready
   */
  markAllAsRead: async (): Promise<void> => {
    // When backend is ready:
    // await apiClient.put(ENDPOINTS.MARK_ALL_AS_READ);
  },

  /**
   * Delete a notification
   * TODO: Implement when backend ready
   */
  delete: async (_id: string): Promise<void> => {
    // When backend is ready:
    // await apiClient.delete(ENDPOINTS.DELETE(id));
  },

  /**
   * Delete all notifications
   * TODO: Implement when backend ready
   */
  deleteAll: async (): Promise<void> => {
    // When backend is ready:
    // await apiClient.delete(ENDPOINTS.DELETE_ALL);
  },
};

// ============================================================================
// REAL-TIME NOTIFICATIONS (SignalR/WebSocket)
// ============================================================================

/**
 * SignalR Hub connection for real-time notifications
 * TODO: Implement when backend ready
 *
 * Events to handle:
 * - 'ExcuseStatusChanged' -> triggers excuseApproved/excuseRejected
 * - 'DeviceRequestStatusChanged' -> triggers deviceRequestApproved/Rejected
 * - 'SessionStarted' -> triggers sessionStarted notification
 * - 'NewExcuseReceived' -> for teachers
 * - 'AttendanceRecorded' -> confirmation for students
 *
 * Example implementation:
 *
 * import * as signalR from '@microsoft/signalr';
 *
 * export const notificationHub = {
 *   connection: null as signalR.HubConnection | null,
 *
 *   connect: async (accessToken: string) => {
 *     this.connection = new signalR.HubConnectionBuilder()
 *       .withUrl('/hubs/notifications', {
 *         accessTokenFactory: () => accessToken,
 *       })
 *       .withAutomaticReconnect()
 *       .build();
 *
 *     await this.connection.start();
 *   },
 *
 *   disconnect: async () => {
 *     await this.connection?.stop();
 *   },
 *
 *   onNotification: (callback: (notification: Notification) => void) => {
 *     this.connection?.on('ReceiveNotification', callback);
 *   },
 * };
 */

export default notificationsApi;
