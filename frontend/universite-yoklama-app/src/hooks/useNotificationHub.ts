import { useEffect, useRef } from 'react';
import * as signalR from '@microsoft/signalr';
import { useAuth } from '@/contexts/AuthContext';
import { STORAGE_KEYS } from '@/utils/constants';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5048/api';
const HUB_URL = `${API_BASE_URL.replace(/\/api\/?$/, '')}/hubs/notifications`;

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
  const { isAuthenticated } = useAuth();
  const connRef = useRef<signalR.HubConnection | null>(null);
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const token =
      sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) ||
      localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    if (!token) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL, {
        accessTokenFactory: () =>
          sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) ||
          localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) ||
          '',
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    connection.on('NotificationReceived', (payload: HubNotificationPayload) => {
      handlersRef.current.onNotificationReceived?.(payload);
    });

    connection.on('UnreadCountChanged', (count: number) => {
      handlersRef.current.onUnreadCountChanged?.(count);
    });

    connection
      .start()
      .then(() => {
        connRef.current = connection;
      })
      .catch((err) => {
        console.warn('[NotificationHub] Connection failed:', err);
      });

    return () => {
      void connection.stop().catch(() => { });
      connRef.current = null;
    };
  }, [isAuthenticated]);
}
