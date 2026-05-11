import { useState, useEffect, useCallback } from 'react';
import { getFingerprint } from '@thumbmarkjs/thumbmarkjs';



export interface UseDeviceFingerprintOptions {

  defer?: boolean;
}


export interface UseDeviceFingerprintReturn {

  fingerprint: string | null;

  isLoading: boolean;

  error: Error | null;

  isFallback: boolean;

  regenerate: () => Promise<void>;

  generate: () => Promise<void>;
}



export function useDeviceFingerprint(
  options: UseDeviceFingerprintOptions = {}
): UseDeviceFingerprintReturn {
  const { defer = false } = options;
  const [fingerprint, setFingerprint] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(!defer);
  const [error, setError] = useState<Error | null>(null);
  const [isFallback, setIsFallback] = useState<boolean>(false);

  const generateFingerprint = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      setIsFallback(false);

      const STORAGE_KEY = 'mtu_device_fp';
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setFingerprint(stored);
        setIsFallback(stored.startsWith('fallback-'));
        if (import.meta.env.DEV) {
          console.log('[useDeviceFingerprint] Using stored fingerprint:', stored);
        }
        return;
      }

      const visitorId = await getFingerprint();

      localStorage.setItem(STORAGE_KEY, visitorId);
      setFingerprint(visitorId);

      if (import.meta.env.DEV) {
        console.log('[useDeviceFingerprint] Generated and stored fingerprint:', visitorId);
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Unknown error';
      console.warn('[useDeviceFingerprint] ThumbmarkJS failed, using UUID fallback. Reason:', reason);

      const uuid =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);

      const fallbackId = `fallback-${uuid}`;

      try {
        sessionStorage.setItem('mtu_device_fp_fallback', fallbackId);
      } catch {
      }

      setError(new Error(reason));
      setFingerprint(fallbackId);
      setIsFallback(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const regenerate = useCallback(async () => {
    await generateFingerprint();
  }, [generateFingerprint]);

  useEffect(() => {
    if (!defer) {
      generateFingerprint();
    }
  }, [defer, generateFingerprint]);

  return {
    fingerprint,
    isLoading,
    error,
    isFallback,
    regenerate,
    generate: generateFingerprint,
  };
}

export default useDeviceFingerprint;
