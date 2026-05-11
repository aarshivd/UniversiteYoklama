import { useState, useCallback, useMemo } from 'react';
import {
  startRegistration,
  startAuthentication,
  browserSupportsWebAuthn,
} from '@simplewebauthn/browser';
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/types';
import { webAuthnApi } from '@/services/api/webAuthnApi';
import type { WebAuthnCredential, WebAuthnResult } from '@/services/api/webAuthnApi';
import { persistCapabilitiesFromRegistrationResponse } from '@/utils/credentialCapabilities';
import { parseFlagsFromAttestation } from '@/utils/passkeyFlags';


export interface UseWebAuthnReturn {

  isSupported: boolean;

  isLoading: boolean;

  error: string | null;

  registerCredential: (deviceName?: string) => Promise<WebAuthnResult | null>;

  authenticateWithWebAuthn: (email: string) => Promise<WebAuthnResult | null>;

  getCredentials: () => Promise<WebAuthnCredential[]>;

  deleteCredential: (id: number) => Promise<boolean>;

  clearError: () => void;
}


export function useWebAuthn(): UseWebAuthnReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSupported = useMemo(() => browserSupportsWebAuthn(), []);

  const clearError = useCallback(() => setError(null), []);

  const registerCredential = useCallback(
    async (deviceName?: string): Promise<WebAuthnResult | null> => {
      if (!isSupported) {
        setError('Bu tarayıcı biyometrik doğrulamayı desteklemiyor.');
        return null;
      }

      setIsLoading(true);
      setError(null);

      try {
        const optionsResponse = await webAuthnApi.getRegisterOptions(deviceName);
        if (!optionsResponse.success || !optionsResponse.optionsJson) {
          setError(optionsResponse.message || 'Registration options alınamadı.');
          return null;
        }

        const optionsJSON = JSON.parse(
          optionsResponse.optionsJson,
        ) as PublicKeyCredentialCreationOptionsJSON;

        let registrationResponse: RegistrationResponseJSON;
        try {
          registrationResponse = await startRegistration({ optionsJSON });
        } catch (err) {
          if (err instanceof Error && err.name === 'InvalidStateError') {
            setError('Bu cihaz zaten kayıtlı.');
          } else if (err instanceof Error && err.name === 'NotAllowedError') {
            setError('Biyometrik doğrulama reddedildi veya zaman aşımına uğradı.');
          } else {
            setError(err instanceof Error ? err.message : 'Biyometrik kayıt iptal edildi.');
          }
          return null;
        }

        const flags = parseFlagsFromAttestation(registrationResponse.response.attestationObject);
        if (flags?.be) {
          setError(
            'Bu cihazda iCloud Keychain veya Google Password Manager senkronizasyonlu passkey oluşturuldu. ' +
            'Üniversite güvenlik politikası gereği, lütfen bu cihaza özel (cihaz-bağımlı) passkey oluşturun. ' +
            'Tarayıcı ayarlarından "passkey senkronizasyonu" devre dışı bırakılabilir veya doğrudan platform authenticator (Windows Hello / Touch ID) kullanılmalıdır.'
          );
          return null;
        }

        try {
          persistCapabilitiesFromRegistrationResponse(registrationResponse);
        } catch {

        }

        const attestationJson = JSON.stringify(registrationResponse);
        const result = await webAuthnApi.completeRegister(attestationJson, deviceName);

        if (!result.success) {
          const msg = (result.message || '').toLowerCase();
          if (msg.includes('synced') || msg.includes('senkron') || msg.includes('backup')) {
            setError(
              'Bu cihazda iCloud Keychain veya Google Password Manager senkronizasyonlu passkey oluşturuldu. ' +
              'Üniversite güvenlik politikası gereği, lütfen bu cihaza özel (cihaz-bağımlı) passkey oluşturun.'
            );
          } else {
            setError(result.message || 'Biyometrik kayıt tamamlanamadı.');
          }
        }

        return result;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Biyometrik kayıt sırasında bir hata oluştu.');
        console.error('[useWebAuthn] Registration error:', err);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [isSupported]
  );

  const authenticateWithWebAuthn = useCallback(
    async (email: string): Promise<WebAuthnResult | null> => {
      if (!isSupported) {
        setError('Bu tarayıcı biyometrik doğrulamayı desteklemiyor.');
        return null;
      }

      setIsLoading(true);
      setError(null);

      try {
        const optionsResponse = await webAuthnApi.getLoginOptions(email);
        if (!optionsResponse.success || !optionsResponse.optionsJson) {
          setError(optionsResponse.message || 'Doğrulama seçenekleri alınamadı.');
          return null;
        }

        const optionsJSON = JSON.parse(
          optionsResponse.optionsJson,
        ) as PublicKeyCredentialRequestOptionsJSON;

        let assertionResponse;
        try {
          assertionResponse = await startAuthentication({ optionsJSON });
        } catch (err) {
          if (err instanceof Error && err.name === 'NotAllowedError') {
            setError('Biyometrik doğrulama reddedildi veya zaman aşımına uğradı.');
          } else {
            setError(err instanceof Error ? err.message : 'Biyometrik doğrulama iptal edildi.');
          }
          return null;
        }

        const assertionJson = JSON.stringify(assertionResponse);
        const result = await webAuthnApi.completeLogin(email, assertionJson);

        if (!result.success) {
          setError(result.message || 'Biyometrik doğrulama başarısız.');
        }

        return result;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Biyometrik doğrulama sırasında bir hata oluştu.');
        console.error('[useWebAuthn] Authentication error:', err);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [isSupported]
  );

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

