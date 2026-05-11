import { useEffect, useRef } from 'react';
import { useNetworkStatus } from './useNetworkStatus';
import { flushQueue } from '@services/offline/queueFlush';

/**
 * Network restore tetiklendiğinde offline kuyruğunu otomatik flush eden hook.
 * App root (RootNavigator veya Provider) içinde kullanılır.
 *
 * Davranış: isConnected false → true geçişinde flushQueue çağrılır.
 * Concurrent flush önlenmiştir (queueFlush.ts isFlushing flag).
 */
export function useOfflineFlush(): void {
  const { isConnected } = useNetworkStatus();
  const prevConnected = useRef(isConnected);

  useEffect(() => {
    if (!prevConnected.current && isConnected) {
      void flushQueue();
    }
    prevConnected.current = isConnected;
  }, [isConnected]);
}
