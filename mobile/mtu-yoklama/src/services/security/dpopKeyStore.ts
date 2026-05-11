import * as Keychain from 'react-native-keychain';
import * as LocalAuthentication from 'expo-local-authentication';
import { p256 } from '@noble/curves/nist.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { hardwareDPoP, type SecurityLevel } from 'expo-hardware-dpop';

const KEYCHAIN_SERVICE = 'edu.mtu.yoklama.dpop';
const KEYCHAIN_USER = 'dpop-private-key';

export interface DPoPKeyPair {
  privateKeyHex: string | null; // null when hardware-backed (key never leaves HSM)
  publicJwk: JsonWebKey;
  thumbprint: string;
  isHardwareBacked: boolean;
  /**
   * Hardware key güvenlik seviyesi. STRICT mode'da `software` reddedilir.
   * Phase 1'den itibaren her bind/login isteğinde backend'e bildirilir.
   */
  securityLevel: SecurityLevel;
}

let cachedKeyPair: DPoPKeyPair | null = null;

// ─── helpers ───────────────────────────────────────────────────────────────

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function computeJwkThumbprint(jwk: JsonWebKey): string {
  const canonical = JSON.stringify({ crv: jwk.crv, kty: jwk.kty, x: jwk.x, y: jwk.y });
  const hash = sha256(new TextEncoder().encode(canonical));
  return base64UrlEncode(hash);
}

function publicKeyToJwk(publicKeyBytes: Uint8Array): JsonWebKey {
  if (publicKeyBytes.length !== 65 || publicKeyBytes[0] !== 0x04) {
    throw new Error('Expected uncompressed P-256 public key (65 bytes)');
  }
  return {
    kty: 'EC',
    crv: 'P-256',
    x: base64UrlEncode(publicKeyBytes.slice(1, 33)),
    y: base64UrlEncode(publicKeyBytes.slice(33, 65)),
  };
}

// ─── Hardware-backed path (Android Keystore / iOS Secure Enclave) ──────────

async function initHardwareKeyPair(): Promise<DPoPKeyPair> {
  await hardwareDPoP.generateKey();
  const jwkString = await hardwareDPoP.getPublicJwk();
  const publicJwk = JSON.parse(jwkString) as JsonWebKey;
  const thumbprint = computeJwkThumbprint(publicJwk);

  // Phase 1: cihazın gerçek güvenlik seviyesini sorgula (StrongBox / TEE / Secure Enclave).
  // getSecurityLevel native modülde hata fırlatırsa varsayılan 'software' kabul (en kötü senaryo).
  let securityLevel: SecurityLevel = 'software';
  try {
    const info = await hardwareDPoP.getSecurityLevel();
    securityLevel = info.level;
  } catch (err) {
    console.warn('[DPoP] getSecurityLevel failed, defaulting to software:', err);
  }

  return { privateKeyHex: null, publicJwk, thumbprint, isHardwareBacked: true, securityLevel };
}

// ─── Software fallback path (Keychain AES-GCM wrapped) ────────────────────

async function buildKeyPairFromPrivateHex(privateKeyHex: string): Promise<DPoPKeyPair> {
  const privateKey = hexToBytes(privateKeyHex);
  const publicKey = p256.getPublicKey(privateKey, false);
  const publicJwk = publicKeyToJwk(publicKey);
  const thumbprint = computeJwkThumbprint(publicJwk);
  // Software fallback: Keychain wrap'lı; STRICT mode bu cihazları reddeder.
  return { privateKeyHex, publicJwk, thumbprint, isHardwareBacked: false, securityLevel: 'software' };
}

async function initSoftwareKeyPair(): Promise<DPoPKeyPair> {
  try {
    const creds = await Keychain.getGenericPassword({ service: KEYCHAIN_SERVICE });
    if (creds && creds.password) {
      return await buildKeyPairFromPrivateHex(creds.password);
    }
  } catch (err) {
    console.warn('[DPoP] Keychain read failed, regenerating:', err);
  }

  const privateKey = p256.utils.randomSecretKey();
  const privateKeyHex = bytesToHex(privateKey);

  try {
    await Keychain.setGenericPassword(KEYCHAIN_USER, privateKeyHex, {
      service: KEYCHAIN_SERVICE,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      accessControl: Keychain.ACCESS_CONTROL.USER_PRESENCE,
      storage: Keychain.STORAGE_TYPE.AES_GCM,
    });
  } catch {
    try {
      await Keychain.setGenericPassword(KEYCHAIN_USER, privateKeyHex, {
        service: KEYCHAIN_SERVICE,
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    } catch (err) {
      console.warn('[DPoP] Keychain persist failed (in-memory only):', err);
    }
  }

  return await buildKeyPairFromPrivateHex(privateKeyHex);
}

// ─── Public API ────────────────────────────────────────────────────────────

export async function getDPoPKeyPair(): Promise<DPoPKeyPair> {
  if (cachedKeyPair) return cachedKeyPair;

  if (hardwareDPoP.isAvailable()) {
    try {
      cachedKeyPair = await initHardwareKeyPair();
      return cachedKeyPair;
    } catch (err) {
      console.warn('[DPoP] Hardware key init failed, falling back to software:', err);
    }
  }

  cachedKeyPair = await initSoftwareKeyPair();
  return cachedKeyPair;
}

export async function getDPoPPublicJwk(): Promise<JsonWebKey> {
  return (await getDPoPKeyPair()).publicJwk;
}

export async function getDPoPThumbprint(): Promise<string> {
  return (await getDPoPKeyPair()).thumbprint;
}

function base64UrlToBytes(b64: string): Uint8Array {
  let padded = b64.replace(/-/g, '+').replace(/_/g, '/');
  while (padded.length % 4) padded += '=';
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export async function signDPoP(message: Uint8Array): Promise<Uint8Array> {
  const kp = await getDPoPKeyPair();

  if (kp.isHardwareBacked) {
    try {
      const sigB64 = await hardwareDPoP.sign(base64UrlEncode(message));
      return base64UrlToBytes(sigB64);
    } catch (hwErr) {
      // Biometric-gated key (UserNotAuthenticatedException) or key deleted externally.
      // Clear cache and force generateKey() to regenerate a non-gated key (Fix 1 ensures this).
      console.warn('[DPoP] Hardware sign failed, regenerating key:', hwErr);
      cachedKeyPair = null;
      try { await hardwareDPoP.deleteKey(); } catch { /* ignore */ }
      const fresh = await getDPoPKeyPair();
      if (fresh.isHardwareBacked) {
        const sigB64 = await hardwareDPoP.sign(base64UrlEncode(message));
        return base64UrlToBytes(sigB64);
      }
      const privateKey = hexToBytes(fresh.privateKeyHex!);
      // prehash:false zorunlu — @noble/curves v2 default prehash:true; manuel sha256
// hesabımızı tekrar hash'liyor → sha256(sha256(...)) → backend imza doğrulayamıyor.
return p256.sign(sha256(message), privateKey, { lowS: true, prehash: false });
    }
  }

  // Software path — private key in memory briefly during sign only
  const privateKey = hexToBytes(kp.privateKeyHex!);
  // prehash:false zorunlu — @noble/curves v2 default prehash:true; manuel sha256
// hesabımızı tekrar hash'liyor → sha256(sha256(...)) → backend imza doğrulayamıyor.
return p256.sign(sha256(message), privateKey, { lowS: true, prehash: false });
}

export async function clearDPoPKeyPair(): Promise<void> {
  cachedKeyPair = null;
  if (hardwareDPoP.isAvailable()) {
    try { await hardwareDPoP.deleteKey(); } catch { /* ignore */ }
  }
  try {
    await Keychain.resetGenericPassword({ service: KEYCHAIN_SERVICE });
  } catch { /* ignore */ }
}

/**
 * Phase 3: DPoP key'i biyometrik gating ile yeniden üretir.
 * - Android: setUserAuthenticationRequired + setInvalidatedByBiometricEnrollment
 * - iOS: kSecAccessControlBiometryCurrentSet
 *
 * Etki: Cihaz çalınıp yeni biyometri kayıt edilince eski key kullanılamaz hâle gelir →
 * sign() fail → backend cnf.jkt mismatch → kullanıcı DeviceChangeRequest'e yönlenir.
 *
 * Yeni key oluşturulduğu için eski thumbprint geçersizdir; backend'e yeniden bind gerekir.
 *
 * @throws Error eğer cihazda biyometri kayıtlı değilse
 */
export async function regenerateKeyWithBiometric(): Promise<DPoPKeyPair> {
  if (!hardwareDPoP.isAvailable()) {
    throw new Error('Bu cihazda donanım anahtarı yok; biyometrik bağlama yapılamaz.');
  }
  const bioAvailable = await hardwareDPoP.isBiometryAvailable();
  if (!bioAvailable) {
    throw new Error(
      'Cihazınızda biyometrik kayıt yok. Lütfen Ayarlar > Touch ID/Face ID/Parmak İzi bölümünden aktive edin.',
    );
  }

  const hasHW = await LocalAuthentication.hasHardwareAsync();
  const isEnrolled = await LocalAuthentication.isEnrolledAsync();

  if (hasHW && isEnrolled) {
    const authResult = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Cihaz anahtarını yenilemek için doğrulayın',
      cancelLabel: 'İptal',
      disableDeviceFallback: false,
      fallbackLabel: 'PIN Kullan',
    });
    if (!authResult.success) {
      throw new Error('Biyometrik doğrulama başarısız');
    }
  } else if (hasHW && !isEnrolled) {
    const pinResult = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Cihaz anahtarını yenilemek için doğrulayın',
      cancelLabel: 'İptal',
      disableDeviceFallback: false,
    });
    if (!pinResult.success) {
      throw new Error('Biyometrik doğrulama başarısız');
    }
  }

  await hardwareDPoP.regenerateWithBiometric(true);
  cachedKeyPair = null;

  // Yeni key'i cache'e al (publicJwk + thumbprint + securityLevel hesapla)
  const jwkString = await hardwareDPoP.getPublicJwk();
  const publicJwk = JSON.parse(jwkString) as JsonWebKey;
  const thumbprint = computeJwkThumbprint(publicJwk);
  let securityLevel: SecurityLevel = 'software';
  try {
    const info = await hardwareDPoP.getSecurityLevel();
    securityLevel = info.level;
  } catch { /* ignore */ }

  cachedKeyPair = {
    privateKeyHex: null,
    publicJwk,
    thumbprint,
    isHardwareBacked: true,
    securityLevel,
  };
  return cachedKeyPair;
}
