import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getPushToken,
  onForegroundMessage,
  isPushAvailable,
  getCurrentPermission,
  unregisterPushServiceWorker,
} from '@/services/firebase';
import { devicesApi } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import type { MessagePayload } from 'firebase/messaging';

type PushPermissionState = NotificationPermission | 'unsupported' | 'unconfigured';

export interface UsePushNotificationsResult {
  permission: PushPermissionState;
  available: boolean;
  isRegistering: boolean;
  isUnregistering: boolean;
  currentToken: string | null;
  requestAndRegister: () => Promise<string | null>;
  unregister: () => Promise<void>;
}

function detectPlatform(): 'android' | 'ios' | 'web' {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  return 'web';
}

function detectDeviceName(): string {
  if (typeof navigator === 'undefined') return 'Web';
  const ua = navigator.userAgent || '';
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/Chrome\//i.test(ua)) return 'Chrome';
  if (/Firefox\//i.test(ua)) return 'Firefox';
  if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return 'Safari';
  return 'Web';
}

export function usePushNotifications(): UsePushNotificationsResult {
  const { isAuthenticated } = useAuth();
  const [permission, setPermission] = useState<PushPermissionState>(() => {
    if (!isPushAvailable()) {
      const cur = getCurrentPermission();
      return cur === 'unsupported' ? 'unsupported' : 'unconfigured';
    }
    return getCurrentPermission() as NotificationPermission;
  });
  const [isRegistering, setIsRegistering] = useState(false);
  const [isUnregistering, setIsUnregistering] = useState(false);
  const [currentToken, setCurrentToken] = useState<string | null>(null);
  const foregroundUnsubRef = useRef<(() => void) | null>(null);

  const setupForegroundListener = useCallback(async () => {
    if (foregroundUnsubRef.current) return;
    const unsub = await onForegroundMessage((payload: MessagePayload) => {
      const title = payload.notification?.title ?? 'MTÜ Yoklama';
      const body = payload.notification?.body ?? '';

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        const n = new Notification(title, {
          body,
          icon: '/mtu-logo.png',
          tag: payload.data?.tag,
        });
        n.onclick = () => {
          if (payload.data?.url) window.location.href = payload.data.url as string;
          n.close();
        };
      }
    });
    foregroundUnsubRef.current = unsub;
  }, []);

  useEffect(() => {
    return () => {
      if (foregroundUnsubRef.current) {
        foregroundUnsubRef.current();
        foregroundUnsubRef.current = null;
      }
    };
  }, []);

  const requestAndRegister = useCallback(async (): Promise<string | null> => {
    if (!isPushAvailable()) {
      setPermission('unconfigured');
      return null;
    }

    if (!isAuthenticated) return null;

    setIsRegistering(true);
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== 'granted') return null;

      const token = await getPushToken();
      if (!token) {
        console.warn('[Push] Token alınamadı (VAPID/SW config eksik olabilir)');
        return null;
      }

      await devicesApi.student.registerPushToken({
        token,
        provider: 'web-push',
        platform: detectPlatform(),
        deviceName: detectDeviceName(),
        locale: navigator.language || 'tr',
      });

      setCurrentToken(token);
      await setupForegroundListener();
      return token;
    } catch (err) {
      console.error('[Push] register failed:', err);
      return null;
    } finally {
      setIsRegistering(false);
    }
  }, [isAuthenticated, setupForegroundListener]);

  const unregister = useCallback(async (): Promise<void> => {
    if (!currentToken) return;
    setIsUnregistering(true);
    try {
      await devicesApi.student.unregisterPushToken(currentToken);
      await unregisterPushServiceWorker();
      if (foregroundUnsubRef.current) {
        foregroundUnsubRef.current();
        foregroundUnsubRef.current = null;
      }
      setCurrentToken(null);
    } catch (err) {
      console.error('[Push] unregister failed:', err);
    } finally {
      setIsUnregistering(false);
    }
  }, [currentToken]);

  return {
    permission,
    available: isPushAvailable(),
    isRegistering,
    isUnregistering,
    currentToken,
    requestAndRegister,
    unregister,
  };
}

