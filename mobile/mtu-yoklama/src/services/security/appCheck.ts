import { Platform } from 'react-native';
import { firebase } from '@react-native-firebase/app-check';

const DEBUG_TOKEN_ANDROID = process.env.EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN_ANDROID;
const DEBUG_TOKEN_IOS = process.env.EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN_IOS;

let initialized = false;
let lastWarning = 0;

export async function initializeAppCheck(): Promise<void> {
  if (initialized) return;
  initialized = true;

  try {
    const provider = firebase.appCheck().newReactNativeFirebaseAppCheckProvider();
    provider.configure({
      android: {
        provider: __DEV__ ? 'debug' : 'playIntegrity',
        debugToken: DEBUG_TOKEN_ANDROID,
      },
      apple: {
        provider: __DEV__ ? 'debug' : 'appAttestWithDeviceCheckFallback',
        debugToken: DEBUG_TOKEN_IOS,
      },
      web: { provider: 'debug', siteKey: 'unused' },
    });
    await firebase.appCheck().initializeAppCheck({ provider, isTokenAutoRefreshEnabled: true });
  } catch (err) {
    if (Date.now() - lastWarning > 60_000) {
      console.warn('[AppCheck] init failed:', err);
      lastWarning = Date.now();
    }
  }
}

export async function getAppCheckToken(forceRefresh = false): Promise<string | null> {
  try {
    const { token } = await firebase.appCheck().getToken(forceRefresh);
    return token || null;
  } catch (err) {
    if (Date.now() - lastWarning > 60_000) {
      console.warn('[AppCheck] getToken failed:', err);
      lastWarning = Date.now();
    }
    return null;
  }
}

export const APPCHECK_HEADER = 'X-Firebase-AppCheck';
export const PLATFORM_HEADER = 'X-Client-Platform';
export const PLATFORM_VALUE = Platform.OS === 'ios' ? 'ios' : 'android';
