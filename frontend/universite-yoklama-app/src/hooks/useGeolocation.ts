import { getNow } from '@/utils/timeUtils';
'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { toast } from '@/components/molecules/Toast';


export interface LocationData {

  latitude: number;

  longitude: number;

  accuracy?: number;

  timestamp?: number;
}


export interface UseGeolocationOptions {

  autoRefresh?: boolean;

  refreshInterval?: number;

  minAccuracy?: number;

  enableHighAccuracy?: boolean;

  maximumAge?: number;

  timeout?: number;

  showToasts?: boolean;
}


export interface UseGeolocationReturn {

  position: LocationData | null;

  loading: boolean;

  isRefreshing: boolean;

  error: string | null;

  isValid: boolean;

  hasPosition: boolean;

  lastUpdated: Date | null;

  getCurrentPosition: () => void;

  startAutoRefresh: () => void;

  stopAutoRefresh: () => void;
}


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

  const isValid = useMemo(() => {
    if (!position) return false;
    if (error) return false;
    if (position.accuracy && position.accuracy > minAccuracy) return false;
    return true;
  }, [position, error, minAccuracy]);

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
        setLastUpdated(getNow());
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

  useEffect(() => {
    getCurrentPosition();

    if (autoRefresh) {
      startAutoRefresh();
    }

    return () => {
      stopAutoRefresh();
    };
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

