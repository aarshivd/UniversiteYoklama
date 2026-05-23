import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import * as Notifications from 'expo-notifications';

export type NotificationPermissionStatus = 'granted' | 'denied' | 'undetermined';

export function useNotificationPermission() {
  const [status, setStatus] = useState<NotificationPermissionStatus>('undetermined');

  const check = useCallback(async () => {
    try {
      const result = await Notifications.getPermissionsAsync();
      if (result.status === 'granted') setStatus('granted');
      else if (result.status === 'denied') setStatus('denied');
      else setStatus('undetermined');
    } catch {
      setStatus('undetermined');
    }
  }, []);

  useEffect(() => {
    void check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });
    return () => sub.remove();
  }, [check]);

  const openSettings = useCallback(() => {
    void Linking.openSettings().catch(() => { });
  }, []);

  return { status, openSettings, refresh: check };
}
