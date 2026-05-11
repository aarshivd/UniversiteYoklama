export function normalizeOsVersion(osVersion?: string | null): string {
  if (!osVersion) return '—';
  const trimmed = osVersion.trim();

  const winMatch = trimmed.match(/^Windows\s+(\d+)\.(\d+)\.(\d+)/i);
  if (winMatch) {
    const major = Number(winMatch[1]);
    const build = Number(winMatch[3]);
    if (major === 10 && build >= 22000) return 'Windows 11';
    if (major === 10) return 'Windows 10';
    if (major >= 11) return `Windows ${major}`;
  }

  const macMatch = trimmed.match(/^macOS\s+(\d+)\.(\d+)(?:\.(\d+))?/i);
  if (macMatch) {
    const major = Number(macMatch[1]);
    const minor = Number(macMatch[2]);
    if (major >= 11) return `macOS ${major}`;
    if (major === 10 && minor >= 15) return 'macOS Catalina+';
  }

  return trimmed;
}

export interface ModelDisplay {
  text: string;
  hint?: string;
  isEmpty: boolean;
}

export function formatDeviceModel(
  model: string | null | undefined,
  platform?: string | null,
): ModelDisplay {
  if (model && model.trim().length > 0) {
    return { text: model.trim(), isEmpty: false };
  }
  if (platform === 'Web' || platform === 'MobileWeb') {
    return {
      text: 'Tarayıcı paylaşmıyor',
      hint: 'Web tarayıcılar gizlilik nedeniyle cihaz modelini istemciye iletmez. Bu alan sadece mobil uygulamada dolu gelir.',
      isEmpty: true,
    };
  }
  return { text: '—', isEmpty: true };
}

export function parseTransports(transports?: string | null): string[] {
  if (!transports) return [];
  try {
    const parsed = JSON.parse(transports);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((x): x is string => typeof x === 'string' && x.length > 0)
        .map((s) => s.trim());
    }
  } catch {
  }
  return transports
    .replace(/[[\]"]/g, '')
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function getTransportLabel(t: string): string {
  switch (t.toLowerCase()) {
    case 'internal':
      return 'Dahili';
    case 'hybrid':
      return 'Hibrit (QR/BLE)';
    case 'usb':
      return 'USB';
    case 'nfc':
      return 'NFC';
    case 'ble':
      return 'Bluetooth LE';
    case 'cable':
      return 'Kablo (caBLE)';
    case 'smart-card':
      return 'Akıllı Kart';
    default:
      return t;
  }
}

export function getSourceLabel(source: 'webauthn' | 'student_device'): string {
  return source === 'webauthn' ? 'WebAuthn / FIDO2' : 'Mobil Uygulama';
}

export function getAttestationLabel(format?: string | null): string {
  if (!format || format === 'none') return 'Yok';
  switch (format.toLowerCase()) {
    case 'android-key':
      return 'Android Key Attestation';
    case 'apple':
    case 'apple-appattest':
      return 'Apple App Attest';
    case 'packed':
      return 'Packed (Genel)';
    case 'tpm':
      return 'Windows TPM';
    case 'fido-u2f':
      return 'FIDO U2F';
    default:
      return format;
  }
}

