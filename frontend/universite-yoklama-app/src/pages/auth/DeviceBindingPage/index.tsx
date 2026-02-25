'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Fingerprint, Loader2, ShieldCheck, CheckCircle2 } from 'lucide-react';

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
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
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
  const [error, setError] = useState<string | null>(null);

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
        setError('Biyometrik kayıt iptal edildi.');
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
        setError(result.message || 'Cihaz kaydı başarısız.');
      }
    } catch (err) {
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError') {
          setError('Biyometrik doğrulama reddedildi veya zaman aşımına uğradı.');
        } else if (err.name === 'SecurityError') {
          setError('Güvenlik hatası: Bu işlem güvenli bir bağlantı (HTTPS) gerektirir.');
        } else if (err.name === 'InvalidStateError') {
          setError('Bu cihaz başka bir öğrenciye kayıtlı. Cihaz değişiklik talebi oluşturmanız gerekiyor.');
        } else {
          setError(`Biyometrik hata: ${err.message}`);
        }
      } else if (err && typeof err === 'object' && 'response' in err) {
        // Extract backend error message from Axios error response
        const axiosErr = err as { response?: { data?: { error?: string; data?: { message?: string } } } };
        const backendMsg = axiosErr.response?.data?.error
          || axiosErr.response?.data?.data?.message;
        setError(backendMsg || 'Cihaz kaydı sırasında bir hata oluştu. Lütfen tekrar deneyin.');
      } else {
        setError('Cihaz kaydı sırasında bir hata oluştu. Lütfen tekrar deneyin.');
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
          aria-label="Giriş sayfasına geri dön"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Giriş Yap</span>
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
            {isComplete ? 'Cihaz Kaydı Tamamlandı' : 'Cihaz Kaydı'}
          </h2>
          <p className="text-mtu-navy-400 text-sm mt-1">
            {isComplete
              ? 'Cihazınız başarıyla kaydedildi'
              : 'Bu cihazı hesabınıza bağlamak için biyometrik doğrulama yapın'}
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
                <h3 className="text-mtu-navy-800 font-medium text-sm">Biyometrik Cihaz Kaydı</h3>
                <p className="text-mtu-navy-400 text-xs mt-1">
                  Cihazınızın parmak izi okuyucusu, yüz tanıma veya güvenlik anahtarı ile
                  hesabınızı güvence altına alın. Sonraki girişlerde bu cihaz üzerinden
                  biyometrik doğrulama yapacaksınız.
                </p>
              </div>
            </div>
          </div>

          {/* Warning */}
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
              <p className="text-amber-700 text-xs">
                <strong>Önemli:</strong> Hesabınıza sadece bir cihaz bağlayabilirsiniz.
                Cihaz değişikliği için yönetici onayı gerekir.
              </p>
            </div>
          </div>

          {/* WebAuthn not supported error */}
          {!isWebAuthnSupported && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200" role="alert">
              <p className="text-red-600 text-sm text-center flex items-center justify-center gap-2">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                Bu tarayıcı biyometrik doğrulamayı desteklemiyor. Lütfen güncel bir tarayıcı kullanın.
              </p>
            </div>
          )}

          {/* Error */}
          {error && (
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
              className="p-3 rounded-xl bg-red-50 border border-red-200"
              role="alert"
              aria-live="polite"
            >
              <p className="text-red-600 text-sm text-center flex items-center justify-center gap-2">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                {error}
              </p>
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
            loadingText="Biyometrik doğrulama bekleniyor..."
            leftIcon={isRegistering ? Loader2 : Fingerprint}
            disabled={!isWebAuthnSupported || isRegistering}
          >
            Cihazı Kaydet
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
            <h3 className="text-mtu-navy-800 font-semibold text-lg">Cihaz Başarıyla Kaydedildi!</h3>
            <p className="text-mtu-navy-400 text-sm mt-1">
              Biyometrik doğrulama başarıyla kaydedildi. Artık bu cihazdan güvenle giriş yapabilirsiniz.
            </p>
          </div>

          {/* Status badge */}
          <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 border border-green-200">
            <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" aria-hidden="true" />
            <span className="text-green-700 text-sm">Biyometrik Cihaz Kaydı Tamamlandı</span>
          </div>

          <p className="text-mtu-gray-400 text-xs">
            Dashboard'a yönlendiriliyorsunuz...
          </p>
        </motion.div>
      )}
    </div>
  );
}
