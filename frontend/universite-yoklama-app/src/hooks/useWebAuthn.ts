import { useState, useCallback, useMemo } from 'react';
import { webAuthnApi } from '@/services/api/webAuthnApi';
import type { WebAuthnCredential, WebAuthnResult } from '@/services/api/webAuthnApi';

// ============================================================================
// TYPES
// ============================================================================

export interface UseWebAuthnReturn {
  /** WebAuthn bu tarayıcıda destekleniyor mu */
  isSupported: boolean;
  /** İşlem devam ediyor mu */
  isLoading: boolean;
  /** Hata mesajı */
  error: string | null;
  /** Biyometrik cihaz kayıt et (authenticated - student) */
  registerCredential: (deviceName?: string) => Promise<WebAuthnResult | null>;
  /** Biyometrik doğrulama ile giriş yap (anonymous) */
  authenticateWithWebAuthn: (email: string) => Promise<WebAuthnResult | null>;
  /** Kayıtlı credential'ları al */
  getCredentials: () => Promise<WebAuthnCredential[]>;
  /** Credential sil */
  deleteCredential: (id: number) => Promise<boolean>;
  /** Hata temizle */
  clearError: () => void;
}

// ============================================================================
// HELPERS - WebAuthn Binary <-> Base64URL Dönüşümleri
// ============================================================================

/**
 * Base64URL string → Uint8Array
 */
function base64UrlToBuffer(base64url: string): Uint8Array {
  // Base64URL → Base64
  let base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  // Padding ekle
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * ArrayBuffer → Base64URL string
 */
function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/**
 * PublicKeyCredential (Registration) → JSON string for backend
 */
function serializeAttestationResponse(credential: PublicKeyCredential): string {
  const response = credential.response as AuthenticatorAttestationResponse;
  return JSON.stringify({
    id: credential.id,
    rawId: bufferToBase64Url(credential.rawId),
    type: credential.type,
    response: {
      attestationObject: bufferToBase64Url(response.attestationObject),
      clientDataJSON: bufferToBase64Url(response.clientDataJSON),
    },
  });
}

/**
 * PublicKeyCredential (Authentication) → JSON string for backend
 */
function serializeAssertionResponse(credential: PublicKeyCredential): string {
  const response = credential.response as AuthenticatorAssertionResponse;
  return JSON.stringify({
    id: credential.id,
    rawId: bufferToBase64Url(credential.rawId),
    type: credential.type,
    response: {
      authenticatorData: bufferToBase64Url(response.authenticatorData),
      clientDataJSON: bufferToBase64Url(response.clientDataJSON),
      signature: bufferToBase64Url(response.signature),
      userHandle: response.userHandle ? bufferToBase64Url(response.userHandle) : null,
    },
  });
}

// ============================================================================
// HOOK
// ============================================================================

export function useWebAuthn(): UseWebAuthnReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // WebAuthn desteğini kontrol et
  const isSupported = useMemo(() => {
    return (
      typeof window !== 'undefined' &&
      !!window.PublicKeyCredential &&
      typeof window.PublicKeyCredential === 'function'
    );
  }, []);

  const clearError = useCallback(() => setError(null), []);

  // ──────────────────────────────────────────────────────────────────────────
  // REGISTRATION - Biyometrik cihaz kayıt
  // ──────────────────────────────────────────────────────────────────────────
  const registerCredential = useCallback(
    async (deviceName?: string): Promise<WebAuthnResult | null> => {
      if (!isSupported) {
        setError('Bu tarayıcı biyometrik doğrulamayı desteklemiyor.');
        return null;
      }

      setIsLoading(true);
      setError(null);

      try {
        // 1. Backend'den registration options al
        const optionsResponse = await webAuthnApi.getRegisterOptions(deviceName);
        if (!optionsResponse.success || !optionsResponse.optionsJson) {
          setError(optionsResponse.message || 'Registration options alınamadı.');
          return null;
        }

        // 2. Options'ı parse et ve binary dönüşümleri yap
        const options = JSON.parse(optionsResponse.optionsJson);

        // challenge: base64url → ArrayBuffer
        options.challenge = base64UrlToBuffer(options.challenge);

        // user.id: base64url → ArrayBuffer
        if (options.user?.id) {
          options.user.id = base64UrlToBuffer(options.user.id);
        }

        // excludeCredentials: base64url → ArrayBuffer
        if (options.excludeCredentials) {
          options.excludeCredentials = options.excludeCredentials.map(
            (cred: { id: string; type: string; transports?: string[] }) => ({
              ...cred,
              id: base64UrlToBuffer(cred.id),
            })
          );
        }

        // 3. navigator.credentials.create() çağır (kullanıcı biyometrik onay verir)
        const credential = (await navigator.credentials.create({
          publicKey: options,
        })) as PublicKeyCredential | null;

        if (!credential) {
          setError('Biyometrik kayıt iptal edildi.');
          return null;
        }

        // 4. Attestation response'u backend'e gönder
        const attestationJson = serializeAttestationResponse(credential);
        const result = await webAuthnApi.completeRegister(attestationJson, deviceName);

        if (!result.success) {
          setError(result.message || 'Biyometrik kayıt tamamlanamadı.');
        }

        return result;
      } catch (err) {
        if (err instanceof DOMException) {
          if (err.name === 'NotAllowedError') {
            setError('Biyometrik doğrulama reddedildi veya zaman aşımına uğradı.');
          } else if (err.name === 'SecurityError') {
            setError('Güvenlik hatası: Bu işlem güvenli bir bağlantı (HTTPS) gerektirir.');
          } else if (err.name === 'InvalidStateError') {
            setError('Bu cihaz zaten kayıtlı.');
          } else {
            setError(`Biyometrik hata: ${err.message}`);
          }
        } else {
          setError('Biyometrik kayıt sırasında bir hata oluştu.');
        }
        console.error('[useWebAuthn] Registration error:', err);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [isSupported]
  );

  // ──────────────────────────────────────────────────────────────────────────
  // AUTHENTICATION - Biyometrik giriş
  // ──────────────────────────────────────────────────────────────────────────
  const authenticateWithWebAuthn = useCallback(
    async (email: string): Promise<WebAuthnResult | null> => {
      if (!isSupported) {
        setError('Bu tarayıcı biyometrik doğrulamayı desteklemiyor.');
        return null;
      }

      setIsLoading(true);
      setError(null);

      try {
        // 1. Backend'den login options al
        const optionsResponse = await webAuthnApi.getLoginOptions(email);
        if (!optionsResponse.success || !optionsResponse.optionsJson) {
          setError(optionsResponse.message || 'Doğrulama seçenekleri alınamadı.');
          return null;
        }

        // 2. Options'ı parse et ve binary dönüşümleri yap
        const options = JSON.parse(optionsResponse.optionsJson);

        // challenge: base64url → ArrayBuffer
        options.challenge = base64UrlToBuffer(options.challenge);

        // allowCredentials: base64url → ArrayBuffer
        if (options.allowCredentials) {
          options.allowCredentials = options.allowCredentials.map(
            (cred: { id: string; type: string; transports?: string[] }) => ({
              ...cred,
              id: base64UrlToBuffer(cred.id),
            })
          );
        }

        // 3. navigator.credentials.get() çağır (kullanıcı biyometrik onay verir)
        const credential = (await navigator.credentials.get({
          publicKey: options,
        })) as PublicKeyCredential | null;

        if (!credential) {
          setError('Biyometrik doğrulama iptal edildi.');
          return null;
        }

        // 4. Assertion response'u backend'e gönder
        const assertionJson = serializeAssertionResponse(credential);
        const result = await webAuthnApi.completeLogin(email, assertionJson);

        if (!result.success) {
          setError(result.message || 'Biyometrik doğrulama başarısız.');
        }

        return result;
      } catch (err) {
        if (err instanceof DOMException) {
          if (err.name === 'NotAllowedError') {
            setError('Biyometrik doğrulama reddedildi veya zaman aşımına uğradı.');
          } else if (err.name === 'SecurityError') {
            setError('Güvenlik hatası: Bu işlem güvenli bir bağlantı (HTTPS) gerektirir.');
          } else {
            setError(`Biyometrik hata: ${err.message}`);
          }
        } else {
          setError('Biyometrik doğrulama sırasında bir hata oluştu.');
        }
        console.error('[useWebAuthn] Authentication error:', err);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [isSupported]
  );

  // ──────────────────────────────────────────────────────────────────────────
  // CREDENTIAL MANAGEMENT
  // ──────────────────────────────────────────────────────────────────────────
  const getCredentials = useCallback(async (): Promise<WebAuthnCredential[]> => {
    try {
      const result = await webAuthnApi.getCredentials();
      return result.credentials;
    } catch {
      console.error('[useWebAuthn] Error fetching credentials');
      return [];
    }
  }, []);

  const deleteCredential = useCallback(async (id: number): Promise<boolean> => {
    try {
      const result = await webAuthnApi.deleteCredential(id);
      return result.success;
    } catch {
      console.error('[useWebAuthn] Error deleting credential');
      return false;
    }
  }, []);

  return {
    isSupported,
    isLoading,
    error,
    registerCredential,
    authenticateWithWebAuthn,
    getCredentials,
    deleteCredential,
    clearError,
  };
}

export default useWebAuthn;
