/**
 * DPoP Proof Generator — RFC 9449
 * Her API isteğinde DPoP JWT proof oluşturur.
 *
 * DPoP proof yapısı:
 *   Header: { typ: "dpop+jwt", alg: "ES256", jwk: <public key> }
 *   Payload: { htm, htu, jti, iat, ath?, nonce? }
 */

import { SignJWT } from 'jose';
import { getDPoPKeyPair, exportPublicKeyAsJwk } from './dpopKeyStore';

// Server-managed nonce (opsiyonel)
let currentNonce: string | undefined;

/**
 * Server'dan gelen DPoP-Nonce header'ını saklar.
 */
export function setDPoPNonce(nonce: string | undefined): void {
  currentNonce = nonce;
}

/**
 * Geçerli DPoP nonce'u döndürür.
 */
export function getDPoPNonce(): string | undefined {
  return currentNonce;
}

/**
 * SHA-256 hash hesaplar ve Base64URL encode eder.
 * Access token hash (ath claim) için kullanılır.
 */
async function sha256Base64Url(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(data));
  const hashArray = new Uint8Array(hashBuffer);

  // Base64URL encoding (padding yok)
  let binary = '';
  hashArray.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * DPoP proof JWT oluşturur.
 *
 * @param method HTTP method (GET, POST, etc.)
 * @param url Request URL (scheme://host/path, query yok)
 * @param accessToken Varsa JWT access token (ath hash için)
 * @returns DPoP proof JWT string
 */
export async function generateDPoPProof(
  method: string,
  url: string,
  accessToken?: string
): Promise<string> {
  const keyPair = await getDPoPKeyPair();
  const publicJwk = await exportPublicKeyAsJwk();

  // URL'den query string'i kaldır (RFC 9449: scheme://host/path)
  const urlObj = new URL(url);
  const htu = `${urlObj.protocol}//${urlObj.host}${urlObj.pathname}`;

  // Payload
  const payload: Record<string, unknown> = {
    htm: method.toUpperCase(),
    htu,
    jti: crypto.randomUUID(),
    iat: Math.floor(Date.now() / 1000),
  };

  // Access token hash (ath) — token varsa ekle
  if (accessToken) {
    payload.ath = await sha256Base64Url(accessToken);
  }

  // Server nonce (varsa)
  if (currentNonce) {
    payload.nonce = currentNonce;
  }

  // jose kütüphanesi ile DPoP JWT imzala
  const jwt = await new SignJWT(payload as Record<string, string>)
    .setProtectedHeader({
      typ: 'dpop+jwt',
      alg: 'ES256',
      jwk: publicJwk,
    })
    .sign(keyPair.privateKey);

  return jwt;
}
