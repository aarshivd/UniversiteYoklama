import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as signalR from '@microsoft/signalr';
import { useAuth } from '@/contexts/AuthContext';
import { STORAGE_KEYS } from '@/utils/constants';
import { toast } from '@/components/molecules/Toast';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5048/api';
const HUB_URL = `${API_BASE_URL.replace(/\/api\/?$/, '')}/hubs/devices`;

export interface DeviceApprovedPayload {
  requestId: number;
  approvedAt: string;
  adminNotes?: string;
}

export interface DeviceRejectedPayload {
  requestId: number;
  rejectedAt: string;
  reason: string;
  adminNotes?: string;
}

export interface DeviceDeactivatedPayload {
  deviceId: number;
  reason: string;
  deactivatedAt: string;
}

export interface NewDeviceLoginPayload {
  deviceModel?: string;
  ip?: string;
  location?: string;
  loginAt: string;
}

export function useDeviceHub() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const connRef = useRef<signalR.HubConnection | null>(null);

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

    connection.on('DeviceApproved', (_payload: DeviceApprovedPayload) => {
      queryClient.invalidateQueries({ queryKey: ['device-status'] });
      queryClient.invalidateQueries({ queryKey: ['my-devices'] });
      queryClient.invalidateQueries({ queryKey: ['device-quota'] });
      toast.success('Cihaz değişikliği onaylandı.');
    });

    connection.on('DeviceRejected', (payload: DeviceRejectedPayload) => {
      queryClient.invalidateQueries({ queryKey: ['device-status'] });
      queryClient.invalidateQueries({ queryKey: ['my-devices'] });
      toast.error(`Cihaz değişikliği reddedildi${payload.reason ? `: ${payload.reason}` : '.'}`);
    });

    connection.on('DeviceDeactivated', (_payload: DeviceDeactivatedPayload) => {
      queryClient.invalidateQueries({ queryKey: ['my-devices'] });
      toast.warning('Bu cihaz devre dışı bırakıldı. Yeniden giriş gerekiyor.');
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent('auth:logout', { detail: { reason: 'device_deactivated' } }),
        );
      }, 2000);
    });

    connection.on('NewDeviceLogin', (payload: NewDeviceLoginPayload) => {
      const deviceLabel = payload.deviceModel ?? 'bilinmeyen cihaz';
      toast.warning(`Yeni cihazdan giriş: ${deviceLabel}`);
    });

    connection
      .start()
      .then(() => {
        connRef.current = connection;
      })
      .catch((err) => {
        console.warn('[DeviceHub] Connection failed:', err);
      });

    return () => {
      void connection.stop().catch(() => {  });
      connRef.current = null;
    };
  }, [isAuthenticated, queryClient]);
}

