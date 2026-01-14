import { useState, useEffect, useCallback } from 'react';
import FingerprintJS from '@fingerprintjs/fingerprintjs';

// ============================================================================
// USE DEVICE FINGERPRINT HOOK
// ============================================================================
/**
 * Generate and manage device fingerprint for student authentication
 * Uses FingerprintJS to create a unique device identifier
 *
 * @returns {Object} - Device fingerprint data and loading state
 * @property {string | null} fingerprint - The device fingerprint hash
 * @property {boolean} isLoading - Loading state while generating fingerprint
 * @property {Error | null} error - Error if fingerprint generation fails
 * @property {() => Promise<void>} regenerate - Function to regenerate fingerprint
 */
export function useDeviceFingerprint() {
  const [fingerprint, setFingerprint] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Generate device fingerprint using FingerprintJS
   */
  const generateFingerprint = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Load FingerprintJS agent
      const fpAgent = await FingerprintJS.load();

      // Get visitor identifier (device fingerprint)
      const result = await fpAgent.get();

      // Store the visitor ID (fingerprint hash)
      const visitorId = result.visitorId;
      setFingerprint(visitorId);

      // Log in development
      if (import.meta.env.DEV) {
        console.log('[useDeviceFingerprint] Generated fingerprint:', visitorId);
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

  // Generate fingerprint on mount
  useEffect(() => {
    generateFingerprint();
  }, [generateFingerprint]);

  return {
    fingerprint,
    isLoading,
    error,
    regenerate,
  };
}

export default useDeviceFingerprint;
