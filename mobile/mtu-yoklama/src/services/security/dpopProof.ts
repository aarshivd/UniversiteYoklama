import * as Crypto from 'expo-crypto';
import { sha256 } from '@noble/hashes/sha2.js';
import { getDPoPKeyPair, signDPoP } from './dpopKeyStore';

interface NonceRecord {
  value: string;
  receivedAt: number;
}

let currentNonce: NonceRecord | null = null;
const NONCE_TTL_MS = 4 * 60_000;

export function setDPoPNonce(nonce: string | undefined): void {
  if (!nonce) {
    currentNonce = null;
    return;
  }
  const now = Date.now();
  if (!currentNonce || now >= currentNonce.receivedAt) {
    currentNonce = { value: nonce, receivedAt: now };
  }
}

export function getDPoPNonce(): string | undefined {
  if (!currentNonce) return undefined;
  if (Date.now() - currentNonce.receivedAt > NONCE_TTL_MS) {
    currentNonce = null;
    return undefined;
  }
  return currentNonce.value;
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function sha256Base64Url(input: string): string {
  const hash = sha256(new TextEncoder().encode(input));
  return base64UrlEncode(hash);
}

export async function generateDPoPProof(
  method: string,
  url: string,
  accessToken?: string,
): Promise<string> {
  const keyPair = await getDPoPKeyPair();

  const urlObj = new URL(url);
  const htu = `${urlObj.protocol}//${urlObj.host}${urlObj.pathname}`;

  const header = {
    typ: 'dpop+jwt',
    alg: 'ES256',
    jwk: keyPair.publicJwk,
  };

  const payload: Record<string, unknown> = {
    htm: method.toUpperCase(),
    htu,
    jti: Crypto.randomUUID(),
    iat: Math.floor(Date.now() / 1000),
  };

  if (accessToken) payload.ath = sha256Base64Url(accessToken);
  const nonceValue = getDPoPNonce();
  if (nonceValue) payload.nonce = nonceValue;

  const headerB64 = base64UrlEncode(JSON.stringify(header));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${headerB64}.${payloadB64}`;

  const signature = await signDPoP(new TextEncoder().encode(signingInput));
  const signatureB64 = base64UrlEncode(signature);

  return `${signingInput}.${signatureB64}`;
}
