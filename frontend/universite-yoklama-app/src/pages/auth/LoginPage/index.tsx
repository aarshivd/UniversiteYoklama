'use client';

import { useState, useCallback, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, LogIn, AlertCircle, Fingerprint, Loader2, Smartphone, ArrowRight, CheckCircle2 } from 'lucide-react';

// Mevcut Atom Components
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Checkbox } from '@/components/atoms/Checkbox';

// Context & Hooks
import { useAuth } from '@/contexts/AuthContext';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// API
import { authApi } from '@/services/api/authApi';

// Utils
import { loginSchema, type LoginFormData } from '@/utils/validators';
import { handleApiError } from '@/utils/errorHandler';
import { STORAGE_KEYS, TOKEN_CONFIG, isDualRole } from '@/utils/constants';
import { getDashboardPath } from '@/utils/formatters';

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
// COMPONENT
// ============================================================================

interface LoginLocationState {
  registrationSuccess?: boolean;
  passwordResetSuccess?: boolean;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, setAuthFromExternal, isLoading: authLoading } = useAuth();

  // Accessibility
  const reducedMotion = usePrefersReducedMotion();

  // Success message from registration or password reset redirect
  const locationState = location.state as LoginLocationState | null;
  const [successMessage, setSuccessMessage] = useState<string | null>(() => {
    if (locationState?.registrationSuccess) return 'Kayıt başarılı! Lütfen giriş yaparak cihazınızı kaydedin.';
    if (locationState?.passwordResetSuccess) return 'Şifreniz başarıyla değiştirildi. Yeni şifrenizle giriş yapabilirsiniz.';
    return null;
  });

  // Clear location state so message doesn't reappear on refresh
  useEffect(() => {
    if (locationState?.registrationSuccess || locationState?.passwordResetSuccess) {
      window.history.replaceState({}, '');
    }
  }, [locationState]);

  // Form
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    } satisfies LoginFormData,
    mode: 'onSubmit',
  });

  // Local state
  const [rootError, setRootError] = useState<string | null>(null);
  const [webAuthnStep, setWebAuthnStep] = useState(false);
  const [webAuthnLoading, setWebAuthnLoading] = useState(false);
  const [webAuthnEmail, setWebAuthnEmail] = useState('');

  const rememberMe = watch('rememberMe');

  /**
   * WebAuthn assertion ile giriş — login yanıtındaki assertionOptionsJson kullanılır
   */
  const handleWebAuthnAssertion = useCallback(
    async (email: string, assertionOptionsJson: string) => {
      setRootError(null);
      setWebAuthnLoading(true);

      try {
        // 1. Options parse + binary dönüşüm
        const options = JSON.parse(assertionOptionsJson);
        options.challenge = base64UrlToBuffer(options.challenge);
        if (options.allowCredentials) {
          options.allowCredentials = options.allowCredentials.map(
            (cred: { id: string; type: string; transports?: string[] }) => ({
              ...cred,
              id: base64UrlToBuffer(cred.id),
            })
          );
        }

        // 2. navigator.credentials.get() — kullanıcı biyometrik onay verir
        const credential = (await navigator.credentials.get({
          publicKey: options,
        })) as PublicKeyCredential | null;

        if (!credential) {
          setRootError('Biyometrik doğrulama iptal edildi.');
          return;
        }

        // 3. Assertion'ı backend'e gönder
        const assertionJson = serializeAssertionResponse(credential);
        const result = await authApi.verifyWebAuthn({ email, assertionResponseJson: assertionJson });

        if (result.success && result.token && result.user) {
          // Auth state güncelle ve yönlendir
          setAuthFromExternal(result.token, result.user);
          if (isDualRole(result.user.userType)) {
            const autoInterface = localStorage.getItem('mtu_auto_interface') as 'primary' | 'teacher' | null;
            if (autoInterface) {
              sessionStorage.setItem('mtu_active_interface', autoInterface);
              navigate(autoInterface === 'teacher' ? '/teacher/dashboard' : getDashboardPath(result.user.userType), { replace: true });
            } else {
              sessionStorage.removeItem('mtu_active_interface');
              navigate('/select-interface', { replace: true });
            }
          } else {
            navigate(getDashboardPath(result.user.userType), { replace: true });
          }
        } else {
          setRootError(result.message || 'Biyometrik doğrulama başarısız.');
        }
      } catch (err) {
        if (err instanceof DOMException) {
          if (err.name === 'NotAllowedError') {
            setRootError('Biyometrik doğrulama reddedildi veya zaman aşımına uğradı.');
          } else if (err.name === 'SecurityError') {
            setRootError('Güvenlik hatası: HTTPS bağlantısı gereklidir.');
          } else {
            setRootError(`Biyometrik hata: ${err.message}`);
          }
        } else {
          setRootError('Biyometrik doğrulama sırasında bir hata oluştu.');
        }
        console.error('[LoginPage] WebAuthn assertion error:', err);
      } finally {
        setWebAuthnLoading(false);
      }
    },
    [navigate, setAuthFromExternal]
  );

  // Form submit handler
  const onSubmit = async (data: LoginFormData) => {
    setRootError(null);
    setSuccessMessage(null);
    setWebAuthnStep(false);

    try {
      const response = await login({
        email: data.email,
        password: data.password,
      });

      // WebAuthn doğrulama gerekiyor (öğrenciler)
      if (response.webAuthnRequired) {
        setWebAuthnEmail(data.email);
        setWebAuthnStep(true);

        if (response.webAuthnRegistered && response.assertionOptionsJson) {
          // Kayıtlı cihaz var → assertion başlat
          handleWebAuthnAssertion(data.email, response.assertionOptionsJson);
        } else if (!response.webAuthnRegistered && response.registrationOptionsJson) {
          // Kayıtlı cihaz yok → cihaz kayıt sayfasına yönlendir
          navigate('/device-binding', {
            state: {
              email: data.email,
              registrationOptionsJson: response.registrationOptionsJson,
            },
          });
        }
        return;
      }

      if (!response.success) {
        setRootError(response.message || 'Giriş başarısız. Lütfen bilgilerinizi kontrol edin.');
      }
      // Success case → AuthContext handles redirect
    } catch (error) {
      const errorMessage = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Giriş sırasında bir hata oluştu. Lütfen tekrar deneyin.',
      });
      setRootError(errorMessage);
    }
  };

  const displayError = rootError;

  return (
    <form
      onSubmit={handleSubmit((data) => onSubmit(data))}
      className="space-y-5"
      aria-label="Giriş formu"
    >
      {/* Success Message (from registration or password reset) */}
      {successMessage && (
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.3 }}
          className="p-3 rounded-xl bg-emerald-50 border border-emerald-200"
          role="status"
          aria-live="polite"
        >
          <p className="text-emerald-600 text-sm text-center flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            {successMessage}
          </p>
        </motion.div>
      )}

      {/* WebAuthn Step Indicator */}
      {webAuthnStep && (
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.3 }}
          className="p-4 rounded-xl bg-mtu-turquoise-50 border border-mtu-turquoise-200"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-mtu-turquoise-100">
              {webAuthnLoading ? (
                <Loader2 className={`w-5 h-5 text-mtu-turquoise-600 ${reducedMotion ? '' : 'animate-spin'}`} aria-hidden="true" />
              ) : (
                <Fingerprint className="w-5 h-5 text-mtu-turquoise-600" aria-hidden="true" />
              )}
            </div>
            <div className="flex-1">
              <h3 className="text-mtu-navy-700 font-medium text-sm">Biyometrik Doğrulama</h3>
              <p className="text-mtu-gray-500 text-xs mt-0.5">
                {webAuthnLoading
                  ? 'Biyometrik doğrulama bekleniyor...'
                  : 'Cihazınızın biyometrik doğrulamasını kullanarak giriş yapın.'}
              </p>
            </div>
          </div>

          {/* WebAuthn retry / cancel buttons */}
          {!webAuthnLoading && (
            <div className="flex gap-2 mt-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                fullWidth
                onClick={() => {
                  // Yeniden login yaparak yeni assertion options al
                  setWebAuthnStep(false);
                  setRootError(null);
                }}
                leftIcon={Fingerprint}
              >
                Tekrar Dene
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                fullWidth
                onClick={() => {
                  setWebAuthnStep(false);
                  setRootError(null);
                }}
              >
                İptal
              </Button>
            </div>
          )}
        </motion.div>
      )}

      {/* Root Error */}
      {displayError && (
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
            {displayError}
          </p>
        </motion.div>
      )}

      {/* Email Input */}
      <Input
        variant="glass-light"
        label="E-posta"
        type="email"
        leftIcon={<Mail className="h-5 w-5 text-mtu-navy-400" />}
        placeholder="ornek@ozal.edu.tr"
        error={errors.email?.message}
        disabled={webAuthnStep}
        {...register('email')}
      />

      {/* Password Input */}
      <Input
        variant="glass-light"
        label="Parola"
        type="password"
        leftIcon={<Lock className="h-5 w-5 text-mtu-navy-400" />}
        placeholder="Şifrenizi girin"
        error={errors.password?.message}
        disabled={webAuthnStep}
        {...register('password')}
      />

      {/* Remember Me & Forgot Password */}
      <div className="flex items-center justify-between">
        <Checkbox
          variant="glass-light"
          label="Beni hatırla"
          checked={rememberMe}
          {...register('rememberMe')}
        />

        <Link
          to="/forgot-password"
          className="text-sm text-mtu-turquoise-600 hover:text-mtu-turquoise-500 hover:underline transition-colors"
        >
          Şifremi unuttum
        </Link>
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        variant="secondary"
        fullWidth
        size="lg"
        isLoading={isSubmitting || authLoading}
        loadingText="Giriş yapılıyor..."
        leftIcon={LogIn}
        disabled={webAuthnStep}
      >
        Giriş Yap
      </Button>

      {/* Register Link */}
      <p className="text-center text-mtu-navy-400 text-sm">
        Hesabınız yok mu?{' '}
        <Link
          to="/register"
          className="text-mtu-turquoise-600 hover:text-mtu-turquoise-500 hover:underline transition-colors font-medium"
        >
          Kayıt Ol
        </Link>
      </p>

      {/* Device Change Link */}
      <div className="mt-4">
        <Link
          to="/device-change-request"
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 hover:bg-amber-100 hover:border-amber-400 shadow-sm hover:shadow-amber-100 transition-all duration-200 group"
        >
          <Smartphone className="w-4 h-4 text-amber-500 group-hover:text-amber-600 transition-colors" aria-hidden="true" />
          <span className="text-amber-700 text-sm font-medium group-hover:text-amber-800 transition-colors">
            Cihaz Değişiklik Talebi
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-amber-400 group-hover:text-amber-500 group-hover:translate-x-0.5 transition-all" aria-hidden="true" />
        </Link>
      </div>
    </form>
  );
}
