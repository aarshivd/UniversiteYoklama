

import { SignJWT } from 'jose';
import { getDPoPKeyPair, exportPublicKeyAsJwk } from './dpopKeyStore';

interface NonceRecord {
  value: string;
  receivedAt: number;
  ttlMs: number;
}

const NONCE_DEFAULT_TTL_MS = 4 * 60_000;
const JTI_TTL_MS = 5 * 60_000;
const JTI_CACHE_MAX_SIZE = 5000;
const ATH_CACHE_MAX_SIZE = 8;

let currentNonce: NonceRecord | null = null;
const jtiCache = new Map<string, number>();
const athCache = new Map<string, string>();

export function setDPoPNonce(nonce: string | undefined, ttlMs: number = NONCE_DEFAULT_TTL_MS): void {
  if (!nonce) {
    currentNonce = null;
    return;
  }
  const now = Date.now();
  if (!currentNonce || now >= currentNonce.receivedAt) {
    currentNonce = {
      value: nonce,
      receivedAt: now,
      ttlMs,
    };
  }
}

export function getDPoPNonce(): string | undefined {
  if (!currentNonce) return undefined;
  if (Date.now() - currentNonce.receivedAt > currentNonce.ttlMs) {
    currentNonce = null;
    return undefined;
  }
  return currentNonce.value;
}

function pruneJtiCache(): void {
  const now = Date.now();
  for (const [key, ts] of jtiCache.entries()) {
    if (now - ts > JTI_TTL_MS) jtiCache.delete(key);
  }
  if (jtiCache.size > JTI_CACHE_MAX_SIZE) {
    const oldest = Array.from(jtiCache.entries())
      .sort((a, b) => a[1] - b[1])
      .slice(0, jtiCache.size - JTI_CACHE_MAX_SIZE);
    for (const [k] of oldest) jtiCache.delete(k);
  }
}

function recordJti(jti: string): boolean {
  pruneJtiCache();
  if (jtiCache.has(jti)) return false;
  jtiCache.set(jti, Date.now());
  return true;
}

export function _testResetDPoPState(): void {
  currentNonce = null;
  jtiCache.clear();
  athCache.clear();
}


async function sha256Base64Url(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(data));
  const hashArray = new Uint8Array(hashBuffer);

  let binary = '';
  hashArray.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}


async function getOrComputeAth(accessToken: string): Promise<string> {
  const cached = athCache.get(accessToken);
  if (cached) return cached;
  const hash = await sha256Base64Url(accessToken);
  if (athCache.size >= ATH_CACHE_MAX_SIZE) {
    const firstKey = athCache.keys().next().value;
    if (firstKey) athCache.delete(firstKey);
  }
  athCache.set(accessToken, hash);
  return hash;
}


export async function generateDPoPProof(
  method: string,
  url: string,
  accessToken?: string
): Promise<string> {
  const keyPair = await getDPoPKeyPair();
  const publicJwk = await exportPublicKeyAsJwk();

  const urlObj = new URL(url);
  const htu = `${urlObj.protocol}//${urlObj.host}${urlObj.pathname}`;

  let jti = crypto.randomUUID();
  let attempts = 0;
  while (!recordJti(jti) && attempts < 3) {
    jti = crypto.randomUUID();
    attempts++;
  }
  if (attempts >= 3) {
    throw new Error('DPoP JTI cache collision (extremely rare).');
  }

  const payload: Record<string, unknown> = {
    htm: method.toUpperCase(),
    htu,
    jti,
    iat: Math.floor(Date.now() / 1000),
  };

  if (accessToken) {
    payload.ath = await getOrComputeAth(accessToken);
  }

  const nonceValue = getDPoPNonce();
  if (nonceValue) {
    payload.nonce = nonceValue;
  }

  const jwt = await new SignJWT(payload as Record<string, string>)
    .setProtectedHeader({
      typ: 'dpop+jwt',
      alg: 'ES256',
      jwk: publicJwk,
    })
    .sign(keyPair.privateKey);

  return jwt;
}

