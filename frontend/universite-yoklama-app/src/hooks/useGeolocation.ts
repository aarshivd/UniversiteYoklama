import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp?: number;
}

export const useGeolocation = () => {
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
