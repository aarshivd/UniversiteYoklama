import { Platform } from 'react-native';

const DEV_API_URL = Platform.OS === 'android'
  ? 'http://10.0.2.2:5048/api'
  : 'http://localhost:5048/api';

const PROD_API_URL = 'https://api.yoklama.mtu.edu.tr';

const RESOLVED_API_URL = process.env.EXPO_PUBLIC_API_URL || (__DEV__ ? DEV_API_URL : PROD_API_URL);

if (__DEV__) {
  console.log('[Config] API_BASE_URL =', RESOLVED_API_URL);
}

export const Config = {
  // API
  API_BASE_URL: RESOLVED_API_URL,
  API_TIMEOUT: 15000,

  // Geofence
  GEOFENCE_RADIUS_METERS: 100,
  LOCATION_ACCURACY_THRESHOLD: 100,
  LOCATION_MAX_AGE_MS: 120000,
  LOCATION_RETRY_INTERVAL_MS: 5000,
  LOCATION_MAX_RETRIES: 3,

  // Polling
  POLLING_INTERVAL_MS: 10000,
  UPCOMING_SESSIONS_REFRESH_MS: 60000,

  // Token
  TOKEN_REFRESH_THRESHOLD_MS: 60000,

  // QR
  QR_SCAN_DEBOUNCE_MS: 2000,
  QR_CODE_SIZE_RATIO: 0.55,
  QR_FULLSCREEN_SIZE_RATIO: 0.70,

  // Device
  MAX_DEVICE_CHANGES_PER_SEMESTER: 3,

  // App
  APP_VERSION: '1.0.0',
  APP_NAME: 'MTÜ Yoklama',

  // Animasyon
  ANIMATION_DURATION_FAST: 200,
  ANIMATION_DURATION_NORMAL: 300,
  ANIMATION_DURATION_SLOW: 500,

  // Platform
  IS_IOS: Platform.OS === 'ios',
  IS_ANDROID: Platform.OS === 'android',
} as const;
