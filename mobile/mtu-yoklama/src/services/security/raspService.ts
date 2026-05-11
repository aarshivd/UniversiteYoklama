import { Platform } from 'react-native';
import { talsecStart, setThreatListeners } from 'freerasp-react-native';
import type { TalsecConfig, ThreatEventActions } from 'freerasp-react-native';
import Toast from 'react-native-toast-message';

let initialized = false;

async function reportThreatToBackend(reason: string, severity: 'block' | 'warn'): Promise<void> {
  // Best-effort backend audit. Network kopuksa sessiz geç — RASP kararı her durumda yerel.
  try {
    const { default: apiClient } = await import('@services/api/apiClient');
    const { deviceInfoService } = await import('@services/security/deviceInfo');
    const fingerprint = await deviceInfoService.getFingerprint().catch(() => null);
    await apiClient.post(
      '/security/threat-report',
      {
        reason,
        severity,
        platform: Platform.OS,
        deviceFingerprint: fingerprint,
        timestamp: new Date().toISOString(),
      },
      { timeout: 3000 },
    );
  } catch {
    /* network kopuksa veya endpoint yoksa sessiz geç */
  }
}

function logoutAndBlock(reason: string) {
  void reportThreatToBackend(reason, 'block');
  import('@store/authStore').then(({ useAuthStore }) => {
    void useAuthStore.getState().logout();
  });
  import('@store/sessionStore').then(({ useSessionStore }) => {
    useSessionStore.getState().setBlocked(true, reason);
  });
  Toast.show({ type: 'error', text1: `Güvenlik uyarısı: ${reason}`, visibilityTime: 5000 });
}

function warn(reason: string) {
  void reportThreatToBackend(reason, 'warn');
  Toast.show({ type: 'info', text1: `Güvenlik bildirimi: ${reason}` });
}

const threats: ThreatEventActions = {
  privilegedAccess: () => logoutAndBlock('root/jailbreak'),
  debug: () => { if (!__DEV__) logoutAndBlock('debugger'); else warn('debugger (dev)'); },
  simulator: () => { if (!__DEV__) logoutAndBlock('emulator'); },
  appIntegrity: () => logoutAndBlock('signature_mismatch'),
  hooks: () => logoutAndBlock('hook_detected'),
  deviceBinding: () => logoutAndBlock('device_change'),
  secureHardwareNotAvailable: () => warn('no_hw_keystore'),
  systemVPN: () => warn('vpn_active'),
  passcode: () => warn('no_device_passcode'),
  screenshot: () => warn('screenshot_taken'),
  screenRecording: () => warn('screen_recording'),
  obfuscationIssues: () => warn('obfuscation'),
};

export async function initializeFreeRASP(
  androidPackageName: string,
  iosBundleId: string,
  iosTeamId: string,
): Promise<void> {
  if (initialized) return;
  initialized = true;

  const certHash = process.env.EXPO_PUBLIC_ANDROID_CERT_HASH;
  // Production build'de signing cert hash zorunlu — yoksa repackage koruması devre dışı kalır.
  if (!__DEV__ && Platform.OS === 'android' && !certHash) {
    throw new Error(
      'Production build: EXPO_PUBLIC_ANDROID_CERT_HASH zorunlu. ' +
        'Repackage koruması bu hash olmadan çalışmaz; CI/EAS ortam değişkenlerini kontrol edin.',
    );
  }

  const config: TalsecConfig = {
    androidConfig: {
      packageName: androidPackageName,
      // Prod APK signing cert SHA-256 hash(es) — set EXPO_PUBLIC_ANDROID_CERT_HASH in eas.json production env
      certificateHashes: certHash ? [certHash] : [],
      supportedAlternativeStores: [],
    },
    iosConfig: {
      appBundleId: iosBundleId,
      appTeamId: iosTeamId,
    },
    watcherMail: 'security@yoklama.mtu.edu.tr',
    isProd: !__DEV__,
  };

  try {
    await setThreatListeners(threats);
    await talsecStart(config);
  } catch (err) {
    console.warn('FreeRASP init failed:', err);
  }
}
