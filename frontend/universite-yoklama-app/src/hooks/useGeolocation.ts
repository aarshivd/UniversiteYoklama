'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { toast } from '@/components/molecules/Toast';

/**
 * Location data from geolocation API
 */
export interface LocationData {
  /** Latitude in degrees */
  latitude: number;
  /** Longitude in degrees */
  longitude: number;
  /** Accuracy in meters */
  accuracy?: number;
  /** Timestamp when position was acquired */
  timestamp?: number;
}

/**
 * Options for useGeolocation hook
 */
export interface UseGeolocationOptions {
  /** Enable auto-refresh at specified interval */
  autoRefresh?: boolean;
  /** Refresh interval in milliseconds (default: 4000 - 4 seconds) */
  refreshInterval?: number;
  /** Minimum accuracy in meters for valid location (default: 100) */
  minAccuracy?: number;
  /** Enable high accuracy mode (default: true) */
  enableHighAccuracy?: boolean;
  /** Maximum age of cached position in ms (default: 0) */
  maximumAge?: number;
  /** Timeout for position request in ms (default: 10000) */
  timeout?: number;
  /** Show toast notifications on errors (default: true) */
  showToasts?: boolean;
}

/**
 * Return type for useGeolocation hook
 */
export interface UseGeolocationReturn {
  /** Current position data */
  position: LocationData | null;
  /** Initial loading state */
  loading: boolean;
  /** Refreshing state (after initial load) */
  isRefreshing: boolean;
  /** Error message if any */
  error: string | null;
  /** Location validity based on accuracy threshold */
  isValid: boolean;
  /** Whether position coordinates are available (regardless of accuracy) */
  hasPosition: boolean;
  /** Last updated timestamp */
  lastUpdated: Date | null;
  /** Function to manually refresh position */
  getCurrentPosition: () => void;
  /** Start auto-refresh interval */
  startAutoRefresh: () => void;
  /** Stop auto-refresh interval */
  stopAutoRefresh: () => void;
}

/**
 * Custom hook for getting user's geolocation with auto-refresh support
 *
 * @param options - Configuration options
 * @returns Geolocation state and control functions
 *
 * @example
 * ```tsx
 * const {
 *   position,
 *   loading,
 *   isRefreshing,
 *   isValid,
 *   lastUpdated,
 *   getCurrentPosition,
 * } = useGeolocation({
 *   autoRefresh: true,
 *   refreshInterval: 4000,
 *   minAccuracy: 100,
 * });
 * ```
 */
export const useGeolocation = (options: UseGeolocationOptions = {}): UseGeolocationReturn => {
  const {
    autoRefresh = false,
    refreshInterval = 4000,
    minAccuracy = 100,
    enableHighAccuracy = true,
    maximumAge = 0,
    timeout = 10000,
    showToasts = true,
  } = options;

  const [position, setPosition] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasInitialPosition = useRef(false);

  // Calculate validity based on position and accuracy
  const isValid = useMemo(() => {
    if (!position) return false;
    if (error) return false;
    if (position.accuracy && position.accuracy > minAccuracy) return false;
    return true;
  }, [position, error, minAccuracy]);

  // Check if position is available (regardless of accuracy)
  const hasPosition = useMemo(() => {
    return position !== null && !error;
  }, [position, error]);

  const getCurrentPosition = useCallback(() => {
    if (!navigator.geolocation) {
      const errorMsg = 'Tarayıcınız konum özelliğini desteklemiyor';
      setError(errorMsg);
      setLoading(false);
      if (showToasts) {
        toast.error(errorMsg);
      }
      return;
    }

    // First load vs refresh
    const isFirstLoad = !hasInitialPosition.current;
    if (isFirstLoad) {
      setLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const locationData: LocationData = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
        };
        setPosition(locationData);
        setLastUpdated(new Date());
        setLoading(false);
        setIsRefreshing(false);
        setError(null);
        hasInitialPosition.current = true;
      },
      (err) => {
        setError(err.message);
        setLoading(false);
        setIsRefreshing(false);

        if (showToasts) {
          switch (err.code) {
            case err.PERMISSION_DENIED:
              toast.error('Konum izni reddedildi. Lütfen tarayıcı ayarlarından izin verin.');
              break;
            case err.POSITION_UNAVAILABLE:
              toast.error('Konum bilgisi alınamadı. GPS\'inizin açık olduğunu kontrol edin.');
              break;
            case err.TIMEOUT:
              toast.error('Konum alma isteği zaman aşımına uğradı.');
              break;
            default:
              toast.error('Konum alınırken bir hata oluştu.');
          }
        }
      },
      {
        enableHighAccuracy,
        timeout,
        maximumAge,
      }
    );
  }, [enableHighAccuracy, timeout, maximumAge, showToasts]);

  const startAutoRefresh = useCallback(() => {
    if (intervalRef.current) return;
    intervalRef.current = setInterval(getCurrentPosition, refreshInterval);
  }, [getCurrentPosition, refreshInterval]);

  const stopAutoRefresh = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Initial position request and auto-refresh setup
  useEffect(() => {
    getCurrentPosition();

    if (autoRefresh) {
      startAutoRefresh();
    }

    return () => {
      stopAutoRefresh();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    position,
    loading,
    isRefreshing,
    error,
    isValid,
    hasPosition,
    lastUpdated,
    getCurrentPosition,
    startAutoRefresh,
    stopAutoRefresh,
  };
};

export default useGeolocation;
