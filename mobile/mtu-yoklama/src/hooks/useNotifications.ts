import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsApi, type Notification } from '@services/api/notificationsApi';
import { useNotificationHub, type HubNotificationPayload } from './useNotificationHub';

export function useNotifications() {
  const queryClient = useQueryClient();

  const listQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.list(),
    staleTime: 30_000,
    refetchInterval: 5 * 60_000,
  });

  const countQuery = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: () => notificationsApi.getUnreadCount(),
    staleTime: 30_000,
    refetchInterval: 5 * 60_000,
  });

  useNotificationHub({
    onNotificationReceived: useCallback(
      (payload: HubNotificationPayload) => {
        queryClient.setQueryData<Notification[]>(['notifications'], (prev) => {
          const list = prev ?? [];
          if (list.some((n) => n.id === payload.id)) return list;
          return [{
            id: payload.id,
            type: payload.type,
            title: payload.title,
            message: payload.message,
            isRead: payload.isRead,
            createdAt: payload.createdAt,
            actionUrl: payload.actionUrl ?? undefined,
          } as Notification, ...list];
        });
        queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
      },
      [queryClient],
    ),
    onUnreadCountChanged: useCallback(
      (count: number) => {
        queryClient.setQueryData(['notifications-unread-count'], count);
      },
      [queryClient],
    ),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.deleteOne(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
  };

  return {
    notifications: listQuery.data ?? [],
    unreadCount: countQuery.data ?? 0,
    loading: listQuery.isLoading,
    refreshing: listQuery.isFetching && !listQuery.isLoading,
    markRead: markReadMutation.mutate,
    markAllRead: markAllReadMutation.mutate,
    deleteNotification: deleteMutation.mutate,
    refresh,
  };
}
