export type SecurityLevel = 'tee' | 'tpm' | 'secure_enclave' | 'software';

export interface DetectedCapabilities {
  isHardwareBacked: boolean;
  securityLevel: SecurityLevel;
  authenticatorAttachment: 'platform' | 'cross-platform' | 'unknown';
  capturedAt: number;
}

const STORAGE_KEY = 'mtu_device_caps';
const CAPABILITY_VERSION = 1;

interface StoredEnvelope {
  v: number;
  caps: DetectedCapabilities;
}

export function getStoredCapabilities(): DetectedCapabilities | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredEnvelope;
    if (parsed.v !== CAPABILITY_VERSION || !parsed.caps) return null;
    return parsed.caps;
  } catch {
    return null;
  }
}

export function clearStoredCapabilities(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {

  }
}

function inferSecurityLevelFromUa(ua: string): SecurityLevel {
  if (/Mac OS X|iPhone|iPad|iPod/i.test(ua)) return 'secure_enclave';
  if (/Android/i.test(ua)) return 'tee';
  if (/Windows NT/i.test(ua)) return 'tpm';
  return 'software';
}

type PublicKeyCredentialWithAttachment = PublicKeyCredential & {
  authenticatorAttachment?: string | null;
};

function persistCapabilities(
  rawAttachment: string | null | undefined,
): DetectedCapabilities {
  const attachment: DetectedCapabilities['authenticatorAttachment'] =
    rawAttachment === 'platform'
      ? 'platform'
      : rawAttachment === 'cross-platform'
        ? 'cross-platform'
        : 'unknown';

  const isPlatform = attachment === 'platform';
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';

  const securityLevel: SecurityLevel = isPlatform ? inferSecurityLevelFromUa(ua) : 'software';

  const caps: DetectedCapabilities = {
    isHardwareBacked: isPlatform,
    securityLevel,
    authenticatorAttachment: attachment,
    capturedAt: Date.now(),
  };

  if (typeof localStorage !== 'undefined') {
    try {
      const envelope: StoredEnvelope = { v: CAPABILITY_VERSION, caps };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    } catch {

    }
  }

  return caps;
}

export function persistCapabilitiesFromCredential(cred: PublicKeyCredential): DetectedCapabilities {
  const credWithAttachment = cred as PublicKeyCredentialWithAttachment;
  return persistCapabilities(credWithAttachment.authenticatorAttachment);
}

export function persistCapabilitiesFromRegistrationResponse(response: {
  authenticatorAttachment?: string | null;
}): DetectedCapabilities {
  return persistCapabilities(response.authenticatorAttachment);
}

