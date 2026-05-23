import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as signalR from '@microsoft/signalr';
import { useAuthStore } from '@store/authStore';
import { getAccessToken } from '@services/api/apiClient';
import { Config } from '@constants/config';

const HUB_URL = `${Config.API_BASE_URL.replace(/\/api\/?$/, '').replace(/\/$/, '')}/hubs/notifications`;

export interface HubNotificationPayload {
  id: number;
  type: string;
  category: number;
  categoryName?: string;
  title: string;
  message: string;
  messageKey?: string | null;
  messageParamsJson?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
  actionUrl?: string | null;
}

export interface NotificationHubHandlers {
  onNotificationReceived?: (payload: HubNotificationPayload) => void;
  onUnreadCountChanged?: (count: number) => void;
}

export function useNotificationHub(handlers: NotificationHubHandlers) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const connRef = useRef<signalR.HubConnection | null>(null);
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    if (!isAuthenticated) return;

    let stopped = false;

    const buildConnection = () =>
      new signalR.HubConnectionBuilder()
        .withUrl(HUB_URL, {
          accessTokenFactory: () => getAccessToken() ?? '',
          transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
        })
        .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
        .configureLogging(signalR.LogLevel.Warning)
        .build();

    const start = async () => {
      const connection = buildConnection();
      connection.on('NotificationReceived', (payload: HubNotificationPayload) => {
        handlersRef.current.onNotificationReceived?.(payload);
      });
      connection.on('UnreadCountChanged', (count: number) => {
        handlersRef.current.onUnreadCountChanged?.(count);
      });

      try {
        await connection.start();
        if (!stopped) {
          connRef.current = connection;
        }
      } catch (err) {
        console.warn('[NotificationHub] start failed', err);
      }
    };

    void start();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && connRef.current?.state !== signalR.HubConnectionState.Connected) {
        void start();
      }
    });

    return () => {
      stopped = true;
      sub.remove();
      void connRef.current?.stop().catch(() => { });
      connRef.current = null;
    };
  }, [isAuthenticated]);
}
