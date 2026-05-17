import { initializeSslPinning, isSslPinningAvailable } from 'react-native-ssl-public-key-pinning';

const PROD_HOST = process.env.EXPO_PUBLIC_PINNING_HOST ?? 'api.yoklama.mtu.edu.tr';

function parseHashList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[,\s]+/)
    .map((h) => h.trim())
    .filter((h) => h.length > 0);
}

const PROD_PUBLIC_KEY_HASHES: string[] = [
  ...parseHashList(process.env.EXPO_PUBLIC_SSL_PIN_HASHES_PRIMARY),
  ...parseHashList(process.env.EXPO_PUBLIC_SSL_PIN_HASHES_BACKUP),
  ...parseHashList(process.env.EXPO_PUBLIC_SSL_PIN_HASHES),
].filter((h, i, arr) => arr.indexOf(h) === i);

const isProd = !__DEV__;

if (isProd && PROD_PUBLIC_KEY_HASHES.length < 2) {
  throw new Error(
    '[Security] Production build requires at least 2 SPKI SHA-256 hashes (primary + backup) in ' +
      'EXPO_PUBLIC_SSL_PIN_HASHES_PRIMARY and EXPO_PUBLIC_SSL_PIN_HASHES_BACKUP EAS secrets. ' +
      'iOS pinning library requires min 2 pins for rotation safety.',
  );
}

export type PinnedHttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface PinnedRequestOptions {
  method: PinnedHttpMethod;
  headers?: Record<string, string>;
  body?: string;
  timeoutInterval?: number;
}

export interface PinnedResponse {
  status: number;
  headers: Record<string, string>;
  bodyString: string;
  data: unknown;
}

export class SslPinningError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'SslPinningError';
  }
}

let _pinningInitialized = false;
let _pinningInitPromise: Promise<void> | null = null;

async function ensurePinningInitialized(): Promise<void> {
  if (_pinningInitialized || !isProd) return;
  if (_pinningInitPromise) return _pinningInitPromise;

  if (!isSslPinningAvailable()) {
    console.warn('[sslPinning] Native module not available — pinning disabled for this session.');
    _pinningInitialized = true;
    return;
  }

  _pinningInitPromise = initializeSslPinning({
    [PROD_HOST]: {
      includeSubdomains: true,
      publicKeyHashes: PROD_PUBLIC_KEY_HASHES,
    },
  }).then(() => {
    _pinningInitialized = true;
  });

  return _pinningInitPromise;
}

function normalizeHeaders(input: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  input.forEach((value, key) => {
    out[key.toLowerCase()] = value;
  });
  return out;
}

function tryParseJson(body: string): unknown {
  if (!body) return null;
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}

export async function pinnedRequest(
  url: string,
  options: PinnedRequestOptions,
): Promise<PinnedResponse> {
  await ensurePinningInitialized();

  const controller = new AbortController();
  const timeoutMs = (options.timeoutInterval ?? 30) * 1000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: options.method,
      headers: options.headers,
      body: options.body,
      signal: controller.signal,
    });
    const text = await res.text();
    return {
      status: res.status,
      headers: normalizeHeaders(res.headers),
      bodyString: text,
      data: tryParseJson(text),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/SSL|certificate|pin|trust|public key/i.test(message)) {
      throw new SslPinningError(
        `SSL pin doğrulaması başarısız: ${message}. MITM saldırısı şüphesi veya geçersiz sertifika.`,
        err,
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function isPinningEnabled(): boolean {
  return isProd && PROD_PUBLIC_KEY_HASHES.length > 0;
}
