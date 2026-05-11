import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { getDeviceHubConnection, stopDeviceHubConnection } from '@services/signalr/deviceHub';
import { useAuthStore } from '@store/authStore';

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
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const queryClient = useQueryClient();
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    if (!isAuthenticated) return;

    let cancelled = false;
    let conn: Awaited<ReturnType<typeof getDeviceHubConnection>> | null = null;

    (async () => {
      try {
        conn = await getDeviceHubConnection();
        if (cancelled) return;

        conn.on('DeviceApproved', () => {
          queryClient.invalidateQueries({ queryKey: ['my-devices'] });
          queryClient.invalidateQueries({ queryKey: ['device-quota'] });
          Toast.show({
            type: 'success',
            text1: 'Cihaz değişikliği onaylandı.',
          });
        });

        conn.on('DeviceRejected', (payload: DeviceRejectedPayload) => {
          queryClient.invalidateQueries({ queryKey: ['my-devices'] });
          Toast.show({
            type: 'error',
            text1: 'Cihaz değişikliği reddedildi',
            text2: payload?.reason,
          });
        });

        conn.on('DeviceDeactivated', () => {
          Toast.show({
            type: 'info',
            text1: 'Bu cihaz devre dışı bırakıldı',
            text2: 'Yeniden giriş gerekiyor.',
            visibilityTime: 4000,
          });
          setTimeout(() => {
            void logout();
          }, 2000);
        });

        conn.on('NewDeviceLogin', (payload: NewDeviceLoginPayload) => {
          const deviceLabel = payload?.deviceModel ?? 'bilinmeyen cihaz';
          Toast.show({
            type: 'info',
            text1: 'Yeni cihazdan giriş',
            text2: deviceLabel,
            visibilityTime: 5000,
          });
        });
      } catch (err) {
        console.warn('[DeviceHub] connection failed:', err);
      }
    })();

    return () => {
      cancelled = true;
      if (conn) {
        try {
          conn.off('DeviceApproved');
          conn.off('DeviceRejected');
          conn.off('DeviceDeactivated');
          conn.off('NewDeviceLogin');
        } catch {
          /* ignore */
        }
      }
    };
  }, [isAuthenticated, queryClient, logout]);
}

export { stopDeviceHubConnection };
