import * as ExpoLocation from 'expo-location';

export interface LocationResult {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp: number;
  isMock?: boolean;
}

const ACCURACY_THRESHOLD_METERS = 100;
const MAX_AGE_MS = 120_000;

export const locationService = {
  async requestPermission(): Promise<boolean> {
    const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
    return status === 'granted';
  },

  async getCurrentLocation(): Promise<LocationResult> {
    const { status } = await ExpoLocation.getForegroundPermissionsAsync();
    if (status !== 'granted') {
      const { status: newStatus } = await ExpoLocation.requestForegroundPermissionsAsync();
      if (newStatus !== 'granted') {
        throw new Error('Konum izni verilmedi.');
      }
    }

    const location = await ExpoLocation.getCurrentPositionAsync({
      accuracy: ExpoLocation.Accuracy.High,
    });

    if (
      location.coords.accuracy !== null &&
      location.coords.accuracy !== undefined &&
      location.coords.accuracy > ACCURACY_THRESHOLD_METERS
    ) {
      throw new Error(`Konum hassasiyeti yetersiz (${Math.round(location.coords.accuracy)}m > ${ACCURACY_THRESHOLD_METERS}m).`);
    }

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy ?? undefined,
      timestamp: location.timestamp,
    };
  },
};

export default locationService;
