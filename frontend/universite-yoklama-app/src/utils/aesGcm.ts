const PBKDF2_ITERATIONS = 200_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;
const KEY_LENGTH_BITS = 256;

export class AesGcmError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'AesGcmError';
  }
}

async function deriveKeyFromPin(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  if (pin.length < 4) {
    throw new AesGcmError('PIN en az 4 karakter olmalı.');
  }

  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: KEY_LENGTH_BITS },
    false,
    ['encrypt', 'decrypt'],
  );
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function encryptWithPin(plain: string, pin: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new AesGcmError('Web Crypto API kullanılamıyor (HTTPS gerekli).');
  }

  try {
    const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
    const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
    const key = await deriveKeyFromPin(pin, salt);

    const cipherBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(plain),
    );

    const cipher = new Uint8Array(cipherBuf);
    const combined = new Uint8Array(salt.length + iv.length + cipher.length);
    combined.set(salt, 0);
    combined.set(iv, salt.length);
    combined.set(cipher, salt.length + iv.length);

    return bytesToBase64(combined);
  } catch (err) {
    if (err instanceof AesGcmError) throw err;
    throw new AesGcmError('Şifreleme başarısız.', err);
  }
}

export async function decryptWithPin(b64: string, pin: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new AesGcmError('Web Crypto API kullanılamıyor (HTTPS gerekli).');
  }

  try {
    const combined = base64ToBytes(b64);
    if (combined.length < SALT_BYTES + IV_BYTES + 1) {
      throw new AesGcmError('Şifreli veri bozuk.');
    }

    const salt = combined.slice(0, SALT_BYTES);
    const iv = combined.slice(SALT_BYTES, SALT_BYTES + IV_BYTES);
    const cipher = combined.slice(SALT_BYTES + IV_BYTES);
    const key = await deriveKeyFromPin(pin, salt);

    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
    return new TextDecoder().decode(plainBuf);
  } catch (err) {
    if (err instanceof AesGcmError) throw err;
    throw new AesGcmError('Yanlış PIN veya bozuk veri.', err);
  }
}

export function buildRecoveryKitText(codes: string[], generatedAt: string): string {
  const header = [
    '════════════════════════════════════════════',
    '   MTÜ Yoklama — Recovery Kit',
    '   Üretildi: ' + new Date(generatedAt).toLocaleString('tr-TR'),
    '════════════════════════════════════════════',
    '',
    'Bu dosya AES-256-GCM ile PIN korumalı bir blob içerir.',
    'Decrypt için Security sayfasında "Aç" butonu ile PIN girin.',
    '',
    'Her kod tek kullanımlıktır. Cihaz kaybında recovery için saklayın.',
    '',
    '--- ENCRYPTED KIT BELOW ---',
    '',
  ].join('\n');

  return header + codes.join('\n');
}

