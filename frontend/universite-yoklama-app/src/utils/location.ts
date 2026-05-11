


export interface Coordinates {
  latitude: number;
  longitude: number;
}


export interface LocationData extends Coordinates {

  accuracy: number;

  timestamp: number;
}


export type LocationErrorCode =
  | 'PERMISSION_DENIED'
  | 'POSITION_UNAVAILABLE'
  | 'TIMEOUT'
  | 'NOT_SUPPORTED';


export class LocationError extends Error {
  constructor(
    public readonly code: LocationErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'LocationError';
  }
}



const EARTH_RADIUS_METERS = 6371000;


const DEFAULT_TIMEOUT = 10000;


const DEFAULT_ACCURACY_THRESHOLD = 100;



function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}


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


export function isAccuracyReliable(
  accuracy: number,
  threshold: number = DEFAULT_ACCURACY_THRESHOLD
): boolean {
  return typeof accuracy === 'number' && accuracy > 0 && accuracy <= threshold;
}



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


export function getDistanceBetween(point1: Coordinates, point2: Coordinates): number {
  return calculateDistance(
    point1.latitude,
    point1.longitude,
    point2.latitude,
    point2.longitude
  );
}


export function isWithinRadius(
  center: Coordinates,
  point: Coordinates,
  radiusMeters: number
): boolean {
  const distance = getDistanceBetween(center, point);
  return distance <= radiusMeters;
}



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

  return () => {
    navigator.geolocation.clearWatch(watchId);
  };
}



export function formatCoordinates(coords: Coordinates): string {
  const latDir = coords.latitude >= 0 ? 'N' : 'S';
  const lonDir = coords.longitude >= 0 ? 'E' : 'W';

  return `${Math.abs(coords.latitude).toFixed(4)}°${latDir}, ${Math.abs(coords.longitude).toFixed(4)}°${lonDir}`;
}


export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}



export type GeolocationPosition = Coordinates;

