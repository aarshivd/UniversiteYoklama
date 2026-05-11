import { useCallback, useMemo, useState } from 'react';
import { Passkey } from 'react-native-passkey';
import type {
  PasskeyCreateRequest,
  PasskeyCreateResult,
  PasskeyError,
  PasskeyGetRequest,
  PasskeyGetResult,
} from 'react-native-passkey';
import webAuthnApi, {
  type WebAuthnCredential,
  type WebAuthnResult,
} from '@services/api/webAuthnApi';

export interface UseWebAuthnReturn {
  isSupported: boolean;
  isLoading: boolean;
  error: string | null;
  registerCredential: (deviceName?: string) => Promise<WebAuthnResult | null>;
  authenticateWithWebAuthn: (email: string) => Promise<WebAuthnResult | null>;
  registerWithOptions: (
    optionsJson: string,
    email: string,
    deviceName?: string,
  ) => Promise<WebAuthnResult | null>;
  loginWithOptions: (optionsJson: string, email: string) => Promise<WebAuthnResult | null>;
  getCredentials: () => Promise<WebAuthnCredential[]>;
  deleteCredential: (id: number) => Promise<boolean>;
  clearError: () => void;
}

function serializeAttestation(result: PasskeyCreateResult, email: string): string {
  return JSON.stringify({
    id: result.id,
    rawId: result.rawId,
    type: result.type ?? 'public-key',
    response: {
      attestationObject: result.response.attestationObject,
      clientDataJSON: result.response.clientDataJSON,
    },
    extensions: result.clientExtensionResults ?? {},
    // fido2-net-lib bazı sürümlerde email bilgisini DTO içinde bekliyor
    email,
  });
}

function serializeAssertion(result: PasskeyGetResult): string {
  return JSON.stringify({
    id: result.id,
    rawId: result.rawId,
    type: result.type ?? 'public-key',
    response: {
      authenticatorData: result.response.authenticatorData,
      clientDataJSON: result.response.clientDataJSON,
      signature: result.response.signature,
      userHandle: result.response.userHandle || null,
    },
    extensions: result.clientExtensionResults ?? {},
  });
}

export function useWebAuthn(): UseWebAuthnReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSupported = useMemo(() => {
    try {
      return Passkey.isSupported();
    } catch {
      return false;
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const mapPasskeyError = useCallback((err: unknown): string => {
    const candidate = err as Partial<PasskeyError> | undefined;
    if (candidate && typeof candidate.error === 'string') {
      switch (candidate.error) {
        case 'UserCancelled':
          return 'Biyometrik doğrulama iptal edildi.';
        case 'NotSupported':
          return 'Bu cihaz biyometrik doğrulamayı desteklemiyor.';
        case 'RequestFailed':
          return 'Biyometrik istek başarısız oldu.';
        case 'InvalidChallenge':
          return 'Geçersiz doğrulama isteği.';
        case 'BadConfiguration':
          return 'Passkey yapılandırması eksik (associated domains / digital asset links).';
        case 'NoCredentials':
          return 'Bu cihazda kayıtlı passkey yok.';
        case 'Timeout':
          return 'Biyometrik işlem zaman aşımına uğradı.';
        default:
          return candidate.message ?? 'Biyometrik işlem başarısız.';
      }
    }
    if (err instanceof Error) return err.message;
    return 'Biyometrik işlem sırasında bir hata oluştu.';
  }, []);

  const runCreate = useCallback(async (optionsJson: string): Promise<PasskeyCreateResult> => {
    if (!optionsJson || optionsJson.trim() === '') {
      throw new Error('Boş registration options. Backend WebAuthn yapılandırmasını kontrol edin.');
    }
    const options = JSON.parse(optionsJson) as PasskeyCreateRequest;
    if (!options.challenge || !options.rp?.id || !options.user?.id) {
      throw new Error('Eksik WebAuthn options alanları (challenge/rp.id/user.id).');
    }
    return Passkey.createPlatformKey(options);
  }, []);

  const runGet = useCallback(async (optionsJson: string): Promise<PasskeyGetResult> => {
    if (!optionsJson || optionsJson.trim() === '') {
      throw new Error('Boş login options. Backend WebAuthn yapılandırmasını kontrol edin.');
    }
    const options = JSON.parse(optionsJson) as PasskeyGetRequest;
    if (!options.challenge || !options.rpId) {
      throw new Error('Eksik WebAuthn login options (challenge/rpId).');
    }
    return Passkey.getPlatformKey(options);
  }, []);

  const registerCredential = useCallback(
    async (deviceName?: string): Promise<WebAuthnResult | null> => {
      if (!isSupported) {
        setError('Bu cihaz biyometrik doğrulamayı desteklemiyor.');
        return null;
      }
      setIsLoading(true);
      setError(null);
      try {
        const opts = await webAuthnApi.getRegisterOptions(deviceName);
        if (!opts.success || !opts.optionsJson) {
          setError(opts.message ?? 'Registration options alınamadı.');
          return null;
        }
        const attestation = await runCreate(opts.optionsJson);
        const attestationJson = serializeAttestation(attestation, '');
        const result = await webAuthnApi.completeRegister(attestationJson, deviceName);
        if (!result.success) {
          setError(result.message ?? 'Biyometrik kayıt tamamlanamadı.');
        }
        return result;
      } catch (err) {
        setError(mapPasskeyError(err));
        console.error('[useWebAuthn] Registration error:', err);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [isSupported, mapPasskeyError, runCreate],
  );

  const registerWithOptions = useCallback(
    async (
      optionsJson: string,
      email: string,
      deviceName?: string,
    ): Promise<WebAuthnResult | null> => {
      if (!isSupported) {
        setError('Bu cihaz biyometrik doğrulamayı desteklemiyor.');
        return null;
      }
      setIsLoading(true);
      setError(null);
      try {
        const attestation = await runCreate(optionsJson);
        const attestationJson = serializeAttestation(attestation, email);
        const { authApi } = await import('@services/api/authApi');
        const result = await authApi.registerDevice({
          email,
          attestationResponseJson: attestationJson,
          deviceName,
        });
        if (!result.success) {
          setError(result.message ?? 'Cihaz kaydı tamamlanamadı.');
        }
        return result;
      } catch (err) {
        setError(mapPasskeyError(err));
        console.error('[useWebAuthn] registerWithOptions error:', err);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [isSupported, mapPasskeyError, runCreate],
  );

  const authenticateWithWebAuthn = useCallback(
    async (email: string): Promise<WebAuthnResult | null> => {
      if (!isSupported) {
        setError('Bu cihaz biyometrik doğrulamayı desteklemiyor.');
        return null;
      }
      setIsLoading(true);
      setError(null);
      try {
        const opts = await webAuthnApi.getLoginOptions(email);
        if (!opts.success || !opts.optionsJson) {
          setError(opts.message ?? 'Doğrulama seçenekleri alınamadı.');
          return null;
        }
        const assertion = await runGet(opts.optionsJson);
        const assertionJson = serializeAssertion(assertion);
        const result = await webAuthnApi.completeLogin(email, assertionJson);
        if (!result.success) {
          setError(result.message ?? 'Biyometrik doğrulama başarısız.');
        }
        return result;
      } catch (err) {
        setError(mapPasskeyError(err));
        console.error('[useWebAuthn] Authentication error:', err);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [isSupported, mapPasskeyError, runGet],
  );

  const loginWithOptions = useCallback(
    async (optionsJson: string, email: string): Promise<WebAuthnResult | null> => {
      if (!isSupported) {
        setError('Bu cihaz biyometrik doğrulamayı desteklemiyor.');
        return null;
      }
      setIsLoading(true);
      setError(null);
      try {
        const assertion = await runGet(optionsJson);
        const assertionJson = serializeAssertion(assertion);
        const { authApi } = await import('@services/api/authApi');
        const result = await authApi.verifyWebAuthn({
          email,
          assertionResponseJson: assertionJson,
        });
        if (!result.success) {
          setError(result.message ?? 'Biyometrik doğrulama başarısız.');
        }
        return result;
      } catch (err) {
        setError(mapPasskeyError(err));
        console.error('[useWebAuthn] loginWithOptions error:', err);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [isSupported, mapPasskeyError, runGet],
  );

  const getCredentials = useCallback(async (): Promise<WebAuthnCredential[]> => {
    try {
      const res = await webAuthnApi.getCredentials();
      return res.credentials;
    } catch {
      return [];
    }
  }, []);

  const deleteCredential = useCallback(async (id: number): Promise<boolean> => {
    try {
      const res = await webAuthnApi.deleteCredential(id);
      return res.success;
    } catch {
      return false;
    }
  }, []);

  return {
    isSupported,
    isLoading,
    error,
    registerCredential,
    authenticateWithWebAuthn,
    registerWithOptions,
    loginWithOptions,
    getCredentials,
    deleteCredential,
    clearError,
  };
}

export default useWebAuthn;
