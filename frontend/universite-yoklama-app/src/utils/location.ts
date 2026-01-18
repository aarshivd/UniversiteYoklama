// ═══════════════════════════════════════════════════════════════
// LOCATION UTILITIES
// MTÜ Yoklama Sistemi - Konum Tabanlı İşlemler
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

/**
 * Temel koordinat bilgisi
 */
export interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Genişletilmiş konum bilgisi (accuracy ve timestamp dahil)
 */
export interface LocationData extends Coordinates {
  /** Konum doğruluğu (metre) */
  accuracy: number;
  /** Konum alınma zamanı (timestamp) */
  timestamp: number;
}

/**
 * Konum hata kodları
 */
export type LocationErrorCode =
  | 'PERMISSION_DENIED'
  | 'POSITION_UNAVAILABLE'
  | 'TIMEOUT'
  | 'NOT_SUPPORTED';

/**
 * Konum hatası sınıfı
 */
export class LocationError extends Error {
  constructor(
    public readonly code: LocationErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'LocationError';
  }
}

// ═══════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════

/** Dünya yarıçapı (metre) */
const EARTH_RADIUS_METERS = 6371000;

/** Varsayılan konum alma zaman aşımı (ms) */
const DEFAULT_TIMEOUT = 10000;

/** Varsayılan accuracy eşiği (metre) */
const DEFAULT_ACCURACY_THRESHOLD = 100;

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Dereceyi radyana çevirir
 */
function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Geolocation hata kodunu LocationErrorCode'a çevirir
 */
function mapGeolocationError(error: GeolocationPositionError): LocationError {
  const errorMap: Record<number, { code: LocationErrorCode; message: string }> = {
    1: { code: 'PERMISSION_DENIED', message: 'Konum izni reddedildi.' },
    2: { code: 'POSITION_UNAVAILABLE', message: 'Konum bilgisi kullanılamıyor.' },
    3: { code: 'TIMEOUT', message: 'Konum alma zaman aşımına uğradı.' },
  };

  const mapped = errorMap[error.code] ?? {
    code: 'POSITION_UNAVAILABLE',
    message: 'Konum alınamadı.',
  };

  return new LocationError(mapped.code, mapped.message);
}

// ═══════════════════════════════════════════════════════════════
// VALIDATION FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Koordinatların geçerli olup olmadığını kontrol eder
 * Latitude: -90 ile 90 arası
 * Longitude: -180 ile 180 arası
 */
export function isValidCoordinate(latitude: number, longitude: number): boolean {
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    !Number.isNaN(latitude) &&
    !Number.isNaN(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/**
 * GPS doğruluğunun güvenilir olup olmadığını kontrol eder
 * @param accuracy - Metre cinsinden doğruluk değeri
 * @param threshold - Kabul edilebilir maksimum doğruluk (varsayılan: 100m)
 */
export function isAccuracyReliable(
  accuracy: number,
  threshold: number = DEFAULT_ACCURACY_THRESHOLD
): boolean {
  return typeof accuracy === 'number' && accuracy > 0 && accuracy <= threshold;
}

// ═══════════════════════════════════════════════════════════════
// DISTANCE CALCULATION
// ═══════════════════════════════════════════════════════════════

/**
 * İki koordinat arasındaki mesafeyi hesaplar (Haversine formülü)
 * @returns Mesafe (metre)
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}

/**
 * İki koordinat arasındaki mesafeyi hesaplar (Coordinates nesneleri ile)
 * @returns Mesafe (metre)
 */
export function getDistanceBetween(point1: Coordinates, point2: Coordinates): number {
  return calculateDistance(
    point1.latitude,
    point1.longitude,
    point2.latitude,
    point2.longitude
  );
}

/**
 * Bir noktanın belirtilen yarıçap içinde olup olmadığını kontrol eder
 * @param center - Merkez koordinat
 * @param point - Kontrol edilecek nokta
 * @param radiusMeters - Yarıçap (metre)
 */
export function isWithinRadius(
  center: Coordinates,
  point: Coordinates,
  radiusMeters: number
): boolean {
  const distance = getDistanceBetween(center, point);
  return distance <= radiusMeters;
}

// ═══════════════════════════════════════════════════════════════
// GEOLOCATION API WRAPPERS
// ═══════════════════════════════════════════════════════════════

/**
 * Mevcut konumu alır
 * @param options - Geolocation seçenekleri
 * @throws LocationError
 */
export async function getCurrentLocation(options?: {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
}): Promise<LocationData> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new LocationError('NOT_SUPPORTED', 'Tarayıcı konum özelliğini desteklemiyor.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        });
      },
      (error) => {
        reject(mapGeolocationError(error));
      },
      {
        enableHighAccuracy: options?.enableHighAccuracy ?? true,
        timeout: options?.timeout ?? DEFAULT_TIMEOUT,
        maximumAge: options?.maximumAge ?? 0,
      }
    );
  });
}

/**
 * Konumu gerçek zamanlı takip eder
 * @param onUpdate - Konum güncellemelerinde çağrılacak callback
 * @param onError - Hata durumunda çağrılacak callback
 * @returns Takibi durdurmak için cleanup fonksiyonu
 */
export function watchLocation(
  onUpdate: (location: LocationData) => void,
  onError?: (error: LocationError) => void
): () => void {
  if (!navigator.geolocation) {
    onError?.(new LocationError('NOT_SUPPORTED', 'Tarayıcı konum özelliğini desteklemiyor.'));
    return () => {};
  }

  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      onUpdate({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: position.timestamp,
      });
    },
    (error) => {
      onError?.(mapGeolocationError(error));
    },
    {
      enableHighAccuracy: true,
      timeout: DEFAULT_TIMEOUT,
      maximumAge: 0,
    }
  );

  // Cleanup function
  return () => {
    navigator.geolocation.clearWatch(watchId);
  };
}

// ═══════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Koordinatları formatlı string olarak döndürür
 * Örnek: "38.3552°N, 38.3095°E"
 */
export function formatCoordinates(coords: Coordinates): string {
  const latDir = coords.latitude >= 0 ? 'N' : 'S';
  const lonDir = coords.longitude >= 0 ? 'E' : 'W';

  return `${Math.abs(coords.latitude).toFixed(4)}°${latDir}, ${Math.abs(coords.longitude).toFixed(4)}°${lonDir}`;
}

/**
 * Mesafeyi okunabilir formatta döndürür
 * Örnek: "150 m" veya "2.5 km"
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

// ═══════════════════════════════════════════════════════════════
// BACKWARD COMPATIBILITY
// ═══════════════════════════════════════════════════════════════

/**
 * @deprecated GeolocationPosition yerine Coordinates kullanın
 */
export type GeolocationPosition = Coordinates;
