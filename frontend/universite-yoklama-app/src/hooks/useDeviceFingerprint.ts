import { useState, useEffect, useCallback } from 'react';
import FingerprintJS from '@fingerprintjs/fingerprintjs';

// ============================================================================
// TYPES
// ============================================================================

/**
 * Options for useDeviceFingerprint hook
 */
export interface UseDeviceFingerprintOptions {
  /** If true, fingerprint generation is deferred until manually triggered */
  defer?: boolean;
}

/**
 * Return type for useDeviceFingerprint hook
 */
export interface UseDeviceFingerprintReturn {
  /** The device fingerprint hash (visitorId) */
  fingerprint: string | null;
  /** Loading state while generating fingerprint */
  isLoading: boolean;
  /** Error if fingerprint generation fails */
  error: Error | null;
  /** Function to regenerate fingerprint (useful for retry after error) */
  regenerate: () => Promise<void>;
  /** Function to manually generate fingerprint (when defer=true) */
  generate: () => Promise<void>;
}

// ============================================================================
// USE DEVICE FINGERPRINT HOOK
// ============================================================================

/**
 * Custom hook to generate and manage device fingerprint for student authentication
 * Uses FingerprintJS to create a unique device identifier
 *
 * @returns Device fingerprint data and loading state
 * @example
 * ```tsx
 * const { fingerprint, isLoading, error, regenerate } = useDeviceFingerprint();
 *
 * // Use in login
 * const handleLogin = async (credentials) => {
 *   await login({
 *     ...credentials,
 *     deviceFingerprint: fingerprint,
 *   });
 * };
 *
 * // Show loading state
 * if (isLoading) return <Spinner />;
 *
 * // Handle error with retry
 * if (error) {
 *   return (
 *     <div>
 *       <p>Cihaz tanımlama hatası: {error.message}</p>
 *       <Button onClick={regenerate}>Tekrar Dene</Button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useDeviceFingerprint(
  options: UseDeviceFingerprintOptions = {}
): UseDeviceFingerprintReturn {
  const { defer = false } = options;
  const [fingerprint, setFingerprint] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(!defer);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Generate device fingerprint using FingerprintJS
   */
  const generateFingerprint = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Önce localStorage'dan oku — aynı tarayıcıdan tutarlı fingerprint sağlar
      // FingerprintJS open-source sürümü oturumlar arası farklı visitorId üretebilir
      const STORAGE_KEY = 'mtu_device_fp';
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setFingerprint(stored);
        if (import.meta.env.DEV) {
          console.log('[useDeviceFingerprint] Using stored fingerprint:', stored);
        }
        return;
      }

      // localStorage'da yoksa FingerprintJS ile oluştur
      const fpAgent = await FingerprintJS.load();
      const result = await fpAgent.get();
      const visitorId = result.visitorId;

      // localStorage'a kaydet (kalıcı — sonraki girişlerde aynı değer kullanılır)
      localStorage.setItem(STORAGE_KEY, visitorId);
      setFingerprint(visitorId);

      if (import.meta.env.DEV) {
        console.log('[useDeviceFingerprint] Generated and stored fingerprint:', visitorId);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate device fingerprint';
      const fingerprintError = new Error(errorMessage);
      setError(fingerprintError);
      setFingerprint(null);

      console.error('[useDeviceFingerprint] Error generating fingerprint:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Regenerate fingerprint (useful for retry after error)
   */
  const regenerate = useCallback(async () => {
    await generateFingerprint();
  }, [generateFingerprint]);

  // Generate fingerprint on mount (unless deferred)
  useEffect(() => {
    if (!defer) {
      generateFingerprint();
    }
  }, [defer, generateFingerprint]);

  return {
    fingerprint,
    isLoading,
    error,
    regenerate,
    generate: generateFingerprint,
  };
}

export default useDeviceFingerprint;
