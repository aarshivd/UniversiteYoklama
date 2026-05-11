import * as Location from 'expo-location';
import { Platform } from 'react-native';

export interface SecureLocationResult {
  latitude: number;
  longitude: number;
  accuracy: number;
  /** Phase 7: GPS spoofing tespiti.
   * - Android API 18+: expo-location coords.mocked field'ı doğrudan döner
   * - iOS: doğrudan API yok; suspicious accuracy + jailbreak/VPN proxy sinyalleri ile değerlendirilir
   */
  mocked: boolean;
  /** iOS heuristic flag: backend risk skoru için (accuracy/speed/altitude sanity).
   * Tek başına block tetiklemez; backend DeviceRiskScoreService cross-check yapar.
   */
  iosSuspicious?: boolean;
  timestamp: number;
}

/**
 * Phase 7: Yoklama submit için güvenli konum okuması.
 *
 * Android'de expo-location `coords.mocked` field'ını expose ediyor (API 18+).
 * iOS'ta `mocked` field native API'de yok; sadece açık spoofing'i tespit edemeyiz —
 * jailbreak + suspicious accuracy + VPN sinyalleri bu durumda kullanılır (Phase 9 risk skoru).
 *
 * Backend bu field'ı `IsLocationMocked` olarak DB'ye yazar; STRICT mode'da PendingReview tetikler.
 */
export async function getSecureLocation(): Promise<SecureLocationResult> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Konum izni verilmedi. Yoklama için konum servisi gereklidir.');
  }

  const loc = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.BestForNavigation,
  });

  // expo-location coords türünde mocked alanı opsiyonel — Android'de set edilir, iOS'ta undefined.
  const coords = loc.coords as Location.LocationObjectCoords & { mocked?: boolean };
  const mocked = coords.mocked === true;

  // iOS heuristic: native API yok, üç sinyalin OR'u ile suspicious flag set edilir.
  // Backend DeviceRiskScoreService bu flag'i jailbreak/VPN/AppCheck ile cross-check yapar (Phase 9);
  // tek başına BLOCK tetiklemez, risk skorunu yükseltir.
  let iosSuspicious: boolean | undefined;
  if (Platform.OS === 'ios') {
    const acc = coords.accuracy;
    const spd = coords.speed;
    const alt = coords.altitude;
    iosSuspicious =
      (acc != null && acc > 0 && acc < 5) ||                // gerçek GPS'te nadir, fake app'lerde sabit
      (spd != null && spd > 200) ||                          // 720 km/h üstü → şüpheli
      (alt != null && alt === 0 && acc != null && acc < 10); // sea-level pegged + yüksek accuracy
  }

  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy ?? -1,
    mocked,
    iosSuspicious,
    timestamp: loc.timestamp,
  };
}
