import apiClient from './apiClient';
import * as Device from 'expo-device';
import { getDPoPKeyPair } from '@services/security/dpopKeyStore';
import type { SecurityLevel } from 'expo-hardware-dpop';
import type { User } from '@/types/auth.types';

export interface BindDeviceResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: User;
}

interface BindDeviceRequestBody {
  fingerprint: string;
  deviceName?: string;
  dpopKeyThumbprint?: string;
  isHardwareBacked?: boolean;
  /** Phase 1: cihaz güvenlik seviyesi (StrongBox/TEE/Secure Enclave/Software). */
  securityLevel?: SecurityLevel;
  /** Phase 4/5: Hardware Attestation alanları (opsiyonel — desteklenen cihazlarda zorunlu). */
  attestationFormat?: 'android-x509' | 'ios-appattest';
  attestationPayload?: string;
  attestationKeyId?: string;
  attestationChallenge?: string;
  /** Cihaz model/OS/marka — admin paneli detay görünümü için. */
  deviceModel?: string;
  osVersion?: string;
  brand?: string;
}

function getDeviceMetadata() {
  const modelName = Device.modelName ?? Device.modelId ?? undefined;
  const osPart = Device.osName && Device.osVersion
    ? `${Device.osName} ${Device.osVersion}`
    : Device.osName ?? Device.osVersion ?? undefined;
  return {
    deviceModel: modelName ?? undefined,
    osVersion: osPart ?? undefined,
    brand: Device.brand ?? undefined,
  };
}

export interface AttestationChallengeResponse {
  challenge: string;
}

/**
 * Phase 4/5: Backend'den hardware attestation challenge al (5 dk TTL, one-time).
 * Mobile native attestKey() bu nonce ile çağrılır.
 */
export async function getAttestationChallenge(tempToken: string): Promise<string> {
  const { data } = await apiClient.get<{ data: AttestationChallengeResponse }>(
    '/auth/attestation-challenge',
    { headers: { Authorization: `DPoP ${tempToken}` } },
  );
  return data.data.challenge;
}

/**
 * Mobil cihaz binding — POST /api/auth/bind-device
 * tempToken (login response'undan gelen 5dk geçerli JWT) ile çağrılır.
 *
 * Backend `ExtractDPoPThumbprint(Request)` DPoP header'ından thumbprint okur
 * (apiClient interceptor her isteğe DPoP proof ekler). Body'deki dpopKeyThumbprint
 * + isHardwareBacked alanları defense-in-depth — backend ikisini cross-check edebilir.
 */
export async function bindDevice(
  tempToken: string,
  fingerprint: string,
  deviceName?: string,
  attestation?: { format: 'android-x509' | 'ios-appattest'; payload: string; keyId?: string; challenge: string },
): Promise<BindDeviceResponse> {
  const keyPair = await getDPoPKeyPair();
  const metadata = getDeviceMetadata();
  const body: BindDeviceRequestBody = {
    fingerprint,
    deviceName,
    dpopKeyThumbprint: keyPair.thumbprint,
    isHardwareBacked: keyPair.isHardwareBacked,
    securityLevel: keyPair.securityLevel,
    deviceModel: metadata.deviceModel,
    osVersion: metadata.osVersion,
    brand: metadata.brand,
    ...(attestation && {
      attestationFormat: attestation.format,
      attestationPayload: attestation.payload,
      attestationKeyId: attestation.keyId,
      attestationChallenge: attestation.challenge,
    }),
  };

  // Phase 2: tempToken DPoP scheme ile gönderilir (sender-constrained).
  // Backend DPoPValidationMiddleware tempToken'ın cnf.jkt claim'ini DPoP proof'un
  // JWK thumbprint'i ile karşılaştırır → proof relay attack imkansız.
  // apiClient interceptor zaten DPoP proof header'ı ekliyor (her isteğe).
  const { data } = await apiClient.post<{ data: BindDeviceResponse }>(
    '/auth/bind-device',
    body,
    { headers: { Authorization: `DPoP ${tempToken}` } },
  );
  return data.data;
}

// MyDevices — öğrenci self-service (StudentDevice + WebAuthnCredential birleşik)
export interface MyDevice {
  id: number;
  source: 'student' | 'webauthn';
  deviceName?: string;
  platform?: string;
  registeredAt: string;
  lastSeenAt: string;
  userAgent?: string;
  isHardwareBacked?: boolean;
  securityLevel?: string;
}

export async function getMyDevices(): Promise<MyDevice[]> {
  const { data } = await apiClient.get<{ data: MyDevice[] }>('/devices/my-devices');
  return data.data || [];
}

export async function deactivateMyDevice(source: 'student' | 'webauthn', id: number): Promise<void> {
  await apiClient.delete(`/devices/my-devices/${source}/${id}`);
}

// Backup codes (Google MFA pattern)
export interface BackupCodeStatus {
  activeCount: number;
  totalGenerated: number;
  hasCodes: boolean;
}

export interface BackupCodeGenerateResponse {
  codes: string[];
  generatedAt: string;
  warning: string;
}

export async function getBackupCodeStatus(): Promise<BackupCodeStatus> {
  const { data } = await apiClient.get<{ data: BackupCodeStatus }>('/backupcodes/status');
  return data.data;
}

export async function generateBackupCodes(): Promise<BackupCodeGenerateResponse> {
  const { data } = await apiClient.post<{ data: BackupCodeGenerateResponse }>('/backupcodes/generate');
  return data.data;
}

// Push notification token registration
export interface PushRegisterDto {
  token: string;
  provider: 'fcm' | 'apns' | 'web-push';
  platform: 'android' | 'ios' | 'web';
  deviceName?: string;
  locale?: string;
}

export async function registerPushToken(dto: PushRegisterDto): Promise<void> {
  await apiClient.post('/pushdevices/register', dto);
}

export async function unregisterPushToken(token: string): Promise<void> {
  await apiClient.delete(`/pushdevices/${encodeURIComponent(token)}`);
}

export const devicesApi = {
  bindDevice,
  getAttestationChallenge,
  getMyDevices,
  deactivateMyDevice,
  getBackupCodeStatus,
  generateBackupCodes,
  registerPushToken,
  unregisterPushToken,
};
export default devicesApi;
