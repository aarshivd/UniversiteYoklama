import { requireNativeModule } from 'expo-modules-core';

/**
 * Cihazın hardware key güvenlik seviyesi.
 * - `strongbox`: Android StrongBox (fiziksel ayrı güvenlik çipi, en güçlü)
 * - `tee`: Android Trusted Execution Environment (TEE)
 * - `secure_enclave`: iOS Secure Enclave
 * - `software`: Donanım desteği yok (sadece yazılım fallback)
 */
export type SecurityLevel = 'strongbox' | 'tee' | 'secure_enclave' | 'software';

export interface SecurityLevelInfo {
  level: SecurityLevel;
  isStrongBox: boolean;
  isUserAuthenticationRequired: boolean;
}

export interface AttestationResult {
  /** Android: 'android-x509' (PEM cert chain). iOS: 'ios-appattest' (CBOR). */
  format: 'android-x509' | 'ios-appattest';
  /** Format'a göre PEM (Android) veya base64 CBOR (iOS) payload. */
  payload: string;
  /** Sadece iOS App Attest — generated key ID. */
  keyId?: string;
}

export interface HardwareDPoPModule {
  /**
   * Generates a P-256 key pair in the device's hardware security module
   * (Android Keystore / iOS Secure Enclave). No-op if key already exists.
   */
  generateKey(): Promise<void>;

  /**
   * Returns the public key as a JWK-encoded JSON string.
   */
  getPublicJwk(): Promise<string>;

  /**
   * Signs the provided base64url-encoded message with the hardware key.
   * Returns the raw signature as base64url.
   */
  sign(messageBase64url: string): Promise<string>;

  /**
   * Returns true if hardware key is available (Keystore/Secure Enclave backed).
   */
  isHardwareBacked(): Promise<boolean>;

  /**
   * Deletes the hardware key. Use with caution — invalidates all existing DPoP tokens.
   */
  deleteKey(): Promise<void>;

  // ─── Phase 1+ — Hardware capability + attestation + biometric binding ──────

  /**
   * Cihazın güvenlik seviyesini döndürür (StrongBox/TEE/Secure Enclave/Software).
   * Phase 1'de doldurulacak; sonra her bind/login'de backend'e gönderilir.
   */
  getSecurityLevel(): Promise<SecurityLevelInfo>;

  /**
   * Cihaz için hardware attestation üretir.
   * - Android: KeyGenParameterSpec.setAttestationChallenge(challenge) ile X.509 cert chain
   * - iOS: DCAppAttestService.attestKey(keyId, clientDataHash:challenge) ile CBOR attestation
   *
   * Backend bu payload'ı Google HW Root CA / Apple App Attest root ile doğrular.
   * Phase 4 (Android) ve Phase 5 (iOS) ile doldurulacak.
   *
   * @param challenge Backend'in /api/auth/attestation-challenge endpoint'inden alınan tek-kullanımlık base64url nonce.
   */
  attestKey(challenge: string): Promise<AttestationResult>;

  /**
   * DPoP key'i biyometrik gating ile yeniden üretir.
   * - Android: setUserAuthenticationRequired(true) + setInvalidatedByBiometricEnrollment(true)
   * - iOS: SecAccessControlCreateWithFlags(... .biometryCurrentSet ...)
   *
   * Etki: Yeni parmak izi/Face ID kayıt olunca key invalidate olur (cihaz hırsızlığı koruması).
   * Phase 3 ile doldurulacak.
   *
   * @param invalidateOnEnrollment true → biyometri değişince key kullanılamaz hâle gelir
   */
  regenerateWithBiometric(invalidateOnEnrollment: boolean): Promise<void>;

  /**
   * Cihazda biyometrik kayıt (parmak izi / Face ID / iris) var mı kontrol eder.
   * Phase 3 ile doldurulacak.
   */
  isBiometryAvailable(): Promise<boolean>;
}

let _module: HardwareDPoPModule | null = null;

function getModule(): HardwareDPoPModule | null {
  if (_module !== null) return _module;
  try {
    _module = requireNativeModule('ExpoHardwareDPoP') as HardwareDPoPModule;
    return _module;
  } catch {
    return null;
  }
}

export const hardwareDPoP = {
  isAvailable(): boolean {
    return getModule() !== null;
  },
  generateKey(): Promise<void> {
    return getModule()!.generateKey();
  },
  getPublicJwk(): Promise<string> {
    return getModule()!.getPublicJwk();
  },
  sign(messageBase64url: string): Promise<string> {
    return getModule()!.sign(messageBase64url);
  },
  isHardwareBacked(): Promise<boolean> {
    return getModule()!.isHardwareBacked();
  },
  deleteKey(): Promise<void> {
    return getModule()!.deleteKey();
  },
  // Phase 1+
  getSecurityLevel(): Promise<SecurityLevelInfo> {
    return getModule()!.getSecurityLevel();
  },
  attestKey(challenge: string): Promise<AttestationResult> {
    return getModule()!.attestKey(challenge);
  },
  regenerateWithBiometric(invalidateOnEnrollment: boolean): Promise<void> {
    return getModule()!.regenerateWithBiometric(invalidateOnEnrollment);
  },
  isBiometryAvailable(): Promise<boolean> {
    return getModule()!.isBiometryAvailable();
  },
};
