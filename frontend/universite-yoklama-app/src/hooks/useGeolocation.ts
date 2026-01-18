import { useState, useEffect, useCallback } from 'react';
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
 * Return type for useGeolocation hook
 */
export interface UseGeolocationReturn {
  /** Current position data */
  position: LocationData | null;
  /** Loading state */
  loading: boolean;
  /** Error message if any */
  error: string | null;
  /** Function to manually refresh position */
  getCurrentPosition: () => void;
}

/**
 * Custom hook for getting user's geolocation
 * Automatically requests position on mount and provides manual refresh
 *
 * @returns Geolocation state and refresh function
 * @example
 * ```tsx
 * const { position, loading, error, getCurrentPosition } = useGeolocation();
 *
 * if (loading) return <Spinner />;
 * if (error) return <Error message={error} />;
 *
 * return (
 *   <div>
 *     Lat: {position?.latitude}, Lng: {position?.longitude}
 *     <button onClick={getCurrentPosition}>Refresh</button>
 *   </div>
 * );
 * ```
 */
export const useGeolocation = (): UseGeolocationReturn => {
  const [position, setPosition] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getCurrentPosition = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Tarayıcınız konum özelliğini desteklemiyor');
      toast.error('Tarayıcınız konum özelliğini desteklemiyor');
      return;
    }

    setLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const locationData: LocationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp
        };
        setPosition(locationData);
        setLoading(false);
        // Başarılı konum alındığında toast gösterme (sürekli güncelleme için rahatsız edici olur)
      },
      (error) => {
        setError(error.message);
        setLoading(false);
        
        switch(error.code) {
          case error.PERMISSION_DENIED:
            toast.error('Konum izni reddedildi. Lütfen tarayıcı ayarlarından izin verin.');
            break;
          case error.POSITION_UNAVAILABLE:
            toast.error('Konum bilgisi alınamadı.');
            break;
          case error.TIMEOUT:
            toast.error('Konum alma isteği zaman aşımına uğradı.');
            break;
          default:
            toast.error('Konum alınırken bir hata oluştu.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  }, []);

  useEffect(() => {
    getCurrentPosition();
  }, [getCurrentPosition]);

  return { position, loading, error, getCurrentPosition };
};
