import { Platform } from 'react-native';
import type { LocationResult } from '@services/location/locationService';

export function isMockLocation(location: LocationResult): boolean {
  if (Platform.OS !== 'android') return false;
  return location.isMock === true;
}
