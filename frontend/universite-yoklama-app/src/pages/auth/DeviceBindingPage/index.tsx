'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Fingerprint, Loader2, ShieldCheck, CheckCircle2, ShieldAlert, Lock, Info, RotateCcw } from 'lucide-react';

// Components
import { Button } from '@/components/atoms/Button';

// Context & Hooks
import { useAuth } from '@/contexts/AuthContext';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// API
import { authApi } from '@/services/api/authApi';

// Utils
import { getDashboardPath } from '@/utils/formatters';

// ============================================================================
// TYPES
// ============================================================================
interface LocationState {
  email: string;
  registrationOptionsJson: string;
}

type DeviceErrorType = 'already-registered' | 'not-allowed' | 'security' | 'backend' | 'general';

interface DeviceError {
  type: DeviceErrorType;
  message: string;
}

// ============================================================================
// HELPERS — WebAuthn binary/base64url dönüşümleri
// ============================================================================

function base64UrlToBuffer(base64url: string): Uint8Array {
  let base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) base64 += '=';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]!);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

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

// ============================================================================
// COMPONENT
// ============================================================================
export default function DeviceBindingPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { setAuthFromExternal, user: authUser } = useAuth();

  // Accessibility
  const reducedMotion = usePrefersReducedMotion();

  // Get state from navigation (login'den yönlendirildi)
  const state = location.state as LocationState | null;

  // Redirect if no state
  useEffect(() => {
  
    if (!state?.email || !state?.registrationOptionsJson) {
      navigate('/login', { replace: true });
    }
  }, [state, navigate]);

  // Component state
  const [isRegistering, setIsRegistering] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState<DeviceError | null>(null);

  // WebAuthn desteğini kontrol et
  const isWebAuthnSupported =
    typeof window !== 'undefined' &&
    !!window.PublicKeyCredential &&
    typeof window.PublicKeyCredential === 'function';

  // Auto-redirect to dashboard when complete
  useEffect(() => {
  
    if (isComplete && authUser) {
      const timer = setTimeout(() => {
  
        const dashboardPath = getDashboardPath(authUser.userType);
        navigate(dashboardPath, { replace: true });
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [isComplete, authUser, navigate]);

  // Generate device name from user agent
  const getDeviceName = useCallback((): string => {
  
    const userAgent = navigator.userAgent;
    const browserMatch = userAgent.match(/(Chrome|Firefox|Safari|Edge|Opera|Brave)\/[\d.]+/);
    const osMatch = userAgent.match(/(Windows NT|Mac OS X|Linux|Android|iOS)[\s\d._]*/);
    const browser = browserMatch?.[1] ?? 'Tarayıcı';
    const os = osMatch?.[1]?.replace('NT', '').trim() ?? 'İşletim Sistemi';
    return `${browser} - ${os}`;
  }, []);

  /**
   * WebAuthn registration — login yanıtındaki registrationOptionsJson kullanılır
   */
  const handleRegistration = useCallback(async () => {
  
    if (!state?.registrationOptionsJson || !state?.email) return;

    setError(null);
    setIsRegistering(true);

    try {
      // 1. Options parse + binary dönüşüm
      const options = JSON.parse(state.registrationOptionsJson);
      options.challenge = base64UrlToBuffer(options.challenge);
      if (options.user?.id) {
        options.user.id = base64UrlToBuffer(options.user.id);
      }
      if (options.excludeCredentials) {
        options.excludeCredentials = options.excludeCredentials.map(
          (cred: { id: string; type: string; transports?: string[] }) => ({
            ...cred,
            id: base64UrlToBuffer(cred.id),
          })
        );
      }

      // 2. navigator.credentials.create() — kullanıcı biyometrik onay verir
      const credential = (await navigator.credentials.create({
        publicKey: options,
      })) as PublicKeyCredential | null;

      if (!credential) {
        setError({ type: 'not-allowed', message: t('auth.biometricCancelled') });
        return;
      }

      // 3. Attestation'ı backend'e gönder
      const attestationJson = serializeAttestationResponse(credential);
      const deviceName = getDeviceName();
      const result = await authApi.registerDevice({
        email: state.email,
        attestationResponseJson: attestationJson,
        deviceName,
      });

      if (result.success && result.token && result.user) {
        // Auth state güncelle
        setAuthFromExternal(result.token, result.user);
        setIsComplete(true);
      } else {
        setError({ type: 'backend', message: result.message || t('auth.deviceBindingComplete') });
      }
    } catch (err) {
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError') {
          setError({ type: 'not-allowed', message: t('auth.biometricDenied') });
        } else if (err.name === 'SecurityError') {
          setError({ type: 'security', message: t('auth.securityErrorHttps') });
        } else if (err.name === 'InvalidStateError') {
          setError({ type: 'already-registered', message: t('deviceBindingPage.deviceAlreadyRegistered') });
        } else {
          setError({ type: 'general', message: t('auth.biometricError', { message: err.message }) });
        }
      } else if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { data?: { error?: string; data?: { message?: string } } } };
        const backendMsg = axiosErr.response?.data?.error
          || axiosErr.response?.data?.data?.message;
        setError({ type: 'backend', message: backendMsg || t('deviceBindingPage.registerDevice') });
      } else {
        setError({ type: 'general', message: t('auth.genericError') });
      }
      console.error('[DeviceBindingPage] Registration error:', err);
    } finally {
      setIsRegistering(false);
    }
  }, [state, getDeviceName, setAuthFromExternal]);

  if (!state) {
    return null;
  }

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-6">
        {/* Back Link */}
        <Link
          to="/login"
          className="flex items-center gap-1 text-mtu-navy-400 hover:text-mtu-navy-700 transition-colors text-sm mb-4"
          aria-label={t('auth.backToLogin')}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('auth.loginButton')}</span>
        </Link>

        {/* Title */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-mtu-turquoise-100 mb-4">
            {isComplete ? (
              <CheckCircle2 className="w-8 h-8 text-green-600" aria-hidden="true" />
            ) : (
              <Fingerprint className="w-8 h-8 text-mtu-turquoise-600" aria-hidden="true" />
            )}
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-800">
            {isComplete ? t('auth.deviceBindingComplete') : t('auth.deviceBinding')}
          </h2>
          <p className="text-mtu-navy-400 text-sm mt-1">
            {isComplete
              ? t('auth.deviceBindingCompleteDesc')
              : t('auth.deviceBindingDesc')}
          </p>
        </div>
      </div>

      {/* ═══════════════ REGISTRATION STEP ═══════════════ */}
      {!isComplete && (
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.3 }}
          className="space-y-4"
        >
          {/* WebAuthn Info Card */}
          <div className="p-4 rounded-xl bg-mtu-turquoise-50 border border-mtu-turquoise-200">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-mtu-turquoise-100">
                <Fingerprint className="w-5 h-5 text-mtu-turquoise-600" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <h3 className="text-mtu-navy-800 font-medium text-sm">{t('auth.biometricDeviceRegistration')}</h3>
                <p className="text-mtu-navy-400 text-xs mt-1">
                  {t('auth.biometricDeviceRegistrationDesc')}
                </p>
              </div>
            </div>
          </div>

          {/* Warning */}
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
              <p className="text-amber-700 text-xs">
                <strong>{t('deviceBindingPage.importantWarning')}:</strong> {t('auth.deviceOneAccountWarning')}
              </p>
            </div>
          </div>

          {/* WebAuthn not supported error */}
          {!isWebAuthnSupported && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200" role="alert">
              <p className="text-red-600 text-sm text-center flex items-center justify-center gap-2">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                {t('auth.browserNotSupportedBiometric')}
              </p>
            </div>
          )}

          {/* Error Card */}
          {error && (
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
              role="alert"
              aria-live="polite"
            >
              {error.type === 'already-registered' ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-amber-100">
                      <ShieldAlert className="w-5 h-5 text-amber-600" aria-hidden="true" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-amber-800 font-semibold text-sm">Cihaz Zaten Kayıtlı</h3>
                      <p className="text-amber-700 text-xs mt-1">{error.message}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      to="/login"
                      className="flex-1 text-center px-3 py-2 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-700 text-xs font-medium transition-colors"
                    >
                      Giriş Sayfasına Dön
                    </Link>
                  </div>
                </div>
              ) : error.type === 'not-allowed' ? (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-blue-100">
                      <Info className="w-5 h-5 text-blue-600" aria-hidden="true" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-blue-800 font-semibold text-sm">{t('auth.verificationCancelled')}</h3>
                      <p className="text-blue-700 text-xs mt-1">{error.message}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
   setError(null); handleRegistration(); }}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-700 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t('auth.retry')}
                  </button>
                </div>
              ) : error.type === 'security' ? (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-red-100">
                      <Lock className="w-5 h-5 text-red-600" aria-hidden="true" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-red-800 font-semibold text-sm">{t('auth.securityError')}</h3>
                      <p className="text-red-700 text-xs mt-1">{error.message}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-red-100">
                      <AlertCircle className="w-5 h-5 text-red-600" aria-hidden="true" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-red-800 font-semibold text-sm">{t('auth.errorOccurred')}</h3>
                      <p className="text-red-700 text-xs mt-1">{error.message}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
   setError(null); handleRegistration(); }}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 text-xs font-medium transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {t('auth.retry')}
                    </button>
                    <Link
                      to="/login"
                      className="flex-1 text-center px-3 py-2 rounded-lg bg-mtu-gray-100 hover:bg-mtu-gray-200 text-mtu-gray-600 text-xs font-medium transition-colors"
                    >
                      {t('auth.goToLoginPage')}
                    </Link>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Register Button */}
          <Button
            type="button"
            variant="secondary"
            fullWidth
            size="lg"
            onClick={handleRegistration}
            isLoading={isRegistering}
            loadingText={t('auth.biometricWaitingLong')}
            leftIcon={isRegistering ? Loader2 : Fingerprint}
            disabled={!isWebAuthnSupported || isRegistering}
          >
            {t('auth.registerDevice')}
          </Button>
        </motion.div>
      )}

      {/* ═══════════════ COMPLETE STEP ═══════════════ */}
      {isComplete && (
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          transition={{ duration: reducedMotion ? 0 : 0.3 }}
          className="space-y-4 text-center"
        >
          {/* Success Icon */}
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-50 border border-green-200">
            <CheckCircle2 className="w-10 h-10 text-green-600" aria-hidden="true" />
          </div>

          <div>
            <h3 className="text-mtu-navy-800 font-semibold text-lg">{t('auth.deviceRegisteredSuccess')}</h3>
            <p className="text-mtu-navy-400 text-sm mt-1">
              {t('auth.biometricRegisteredDesc')}
            </p>
          </div>

          {/* Status badge */}
          <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 border border-green-200">
            <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" aria-hidden="true" />
            <span className="text-green-700 text-sm">{t('auth.biometricCompleteStatus')}</span>
          </div>

          <p className="text-mtu-gray-400 text-xs">
            {t('auth.redirectingToDashboard')}
          </p>
        </motion.div>
      )}
    </div>
  );
}
