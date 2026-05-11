import DeviceInfo from 'react-native-device-info';
import * as Crypto from 'expo-crypto';
import { appStorage } from '@store/persistStorage';
import { getDPoPKeyPair } from '@services/security/dpopKeyStore';

const INSTALLATION_ID_KEY = 'device.installationId';

let cachedInstallationId: string | null = null;
let cachedFingerprint: string | null = null;
let cachedReadableModel: string | null = null;

/**
 * HTTP header'lar RFC 7230 gereği US-ASCII olmalı. Türkçe (ğ/ş/ç/ı/İ/Ö/Ü) veya
 * başka non-ASCII karakter içeren değerler Kestrel tarafından 500 ile reddedilir.
 *
 * - NFKD normalize ile bileşik karakterleri decompose (ğ → g + ̆, ş → s + ̧)
 * - Combining diacritics (̀-ͯ) kaldırılır
 * - 'ı'/'İ' bağımsız kod noktaları (decompose olmaz) → manuel map
 * - Geri kalan non-printable ASCII → '_' ile değiştirilir
 *
 * Sonuç: tüm telemetry header değerleri %100 ASCII-safe.
 */
function asciiHeader(s: string | undefined | null, fallback = 'unknown'): string {
  if (!s) return fallback;
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/[^\x20-\x7E]/g, '_')
    .trim() || fallback;
}

async function getOrCreateInstallationId(): Promise<string> {
  if (cachedInstallationId) return cachedInstallationId;
  const existing = appStorage.getString(INSTALLATION_ID_KEY);
  if (existing) {
    cachedInstallationId = existing;
    return existing;
  }
  const fresh = Crypto.randomUUID();
  appStorage.set(INSTALLATION_ID_KEY, fresh);
  cachedInstallationId = fresh;
  return fresh;
}

export const deviceInfoService = {
  async getInstallationId(): Promise<string> {
    return getOrCreateInstallationId();
  },

  getDeviceModel(): string {
    return DeviceInfo.getDeviceId();
  },

  getDeviceBrand(): string {
    return DeviceInfo.getBrand();
  },

  async getReadableModel(): Promise<string> {
    if (cachedReadableModel) return cachedReadableModel;
    try {
      cachedReadableModel = await DeviceInfo.getDeviceName();
    } catch {
      cachedReadableModel = `${DeviceInfo.getBrand()} ${DeviceInfo.getModel()}`.trim();
    }
    return cachedReadableModel;
  },

  getSystemName(): string {
    return DeviceInfo.getSystemName();
  },

  getSystemVersion(): string {
    return DeviceInfo.getSystemVersion();
  },

  getAppVersion(): string {
    return DeviceInfo.getReadableVersion();
  },

  async getFingerprint(): Promise<string> {
    if (cachedFingerprint) return cachedFingerprint;
    const installationId = await getOrCreateInstallationId();
    const canonical = [
      installationId,
      DeviceInfo.getBrand(),
      DeviceInfo.getDeviceId(),
      DeviceInfo.getSystemName(),
      DeviceInfo.getSystemVersion(),
    ].join(':');
    cachedFingerprint = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      canonical,
      { encoding: Crypto.CryptoEncoding.BASE64 },
    );
    return cachedFingerprint;
  },

  async getTelemetryHeaders(): Promise<Record<string, string>> {
    const [fingerprint, installationId] = await Promise.all([
      this.getFingerprint(),
      getOrCreateInstallationId(),
    ]);

    // DPoP key store'dan donanım destek + güvenlik seviyesi (best-effort).
    // Backend AuthController.ExtractDeviceMetadata bu 2 header'ı StudentWebAuthnCredential'a
    // (Phase 1 T1.3) ve StudentDevice'a yazar. Hata durumunda bu 2 header gönderilmez,
    // kayıt akışı bozulmaz.
    let hardwareBacked: string | null = null;
    let securityLevel: string | null = null;
    try {
      const kp = await getDPoPKeyPair();
      hardwareBacked = kp.isHardwareBacked ? 'true' : 'false';
      securityLevel = kp.securityLevel;
    } catch {
      // DPoP key henüz initialize edilmemişse (örn. cold start race) — sessizce geç
    }

    // ASCII sterilize — RFC 7230 ihlalini önler (Türkçe karakter içeren cihaz markası vs).
    const headers: Record<string, string> = {
      'X-Device-Fingerprint': asciiHeader(fingerprint),
      'X-Device-Brand': asciiHeader(DeviceInfo.getBrand()),
      'X-Device-Model': asciiHeader(DeviceInfo.getDeviceId()),
      'X-Device-OS': asciiHeader(`${DeviceInfo.getSystemName()} ${DeviceInfo.getSystemVersion()}`),
      'X-App-Version': asciiHeader(DeviceInfo.getReadableVersion()),
      'X-Installation-Id': asciiHeader(installationId),
    };

    if (hardwareBacked !== null) headers['X-Device-Hardware-Backed'] = hardwareBacked;
    if (securityLevel !== null) headers['X-Device-Security-Level'] = asciiHeader(securityLevel);

    return headers;
  },
};

export default deviceInfoService;
