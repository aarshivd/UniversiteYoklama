'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, LogIn, AlertCircle, Smartphone, Fingerprint, Loader2 } from 'lucide-react';

// Mevcut Atom Components
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Checkbox } from '@/components/atoms/Checkbox';

// Mevcut Auth Components
import { DeviceMismatchModal } from '@/components/auth/DeviceMismatchModal';

// Context & Hooks
import { useAuth } from '@/contexts/AuthContext';
import { useDeviceFingerprint } from '@/hooks/useDeviceFingerprint';
import { useWebAuthn } from '@/hooks/useWebAuthn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Utils
import { loginSchema, type LoginFormData } from '@/utils/validators';
import { handleApiError } from '@/utils/errorHandler';
import { STORAGE_KEYS, TOKEN_CONFIG } from '@/utils/constants';
import { getDashboardPath } from '@/utils/formatters';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading: authLoading } = useAuth();
  const { fingerprint } = useDeviceFingerprint();
  const { isSupported: webAuthnSupported, authenticateWithWebAuthn, isLoading: webAuthnLoading, error: webAuthnError, clearError: clearWebAuthnError } = useWebAuthn();

  // Accessibility: Reduced motion preference
  const reducedMotion = usePrefersReducedMotion();

  // Form state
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
      deviceFingerprint: undefined,
      deviceName: undefined,
    } satisfies LoginFormData,
    mode: 'onSubmit',
  });

  // Local state
  const [showDeviceMismatch, setShowDeviceMismatch] = useState(false);
  const [deviceChangeAllowed, setDeviceChangeAllowed] = useState(false);
  const [rootError, setRootError] = useState<string | null>(null);
  const [webAuthnStep, setWebAuthnStep] = useState(false);
  const [webAuthnEmail, setWebAuthnEmail] = useState('');

  // Watch rememberMe for controlled checkbox
  const rememberMe = watch('rememberMe');

  /**
   * WebAuthn ile giriş yap
   * Backend login sonrası webAuthnRequired=true döndüğünde çağrılır
   */
  const handleWebAuthnLogin = async (email: string) => {
    setRootError(null);
    clearWebAuthnError();

    const result = await authenticateWithWebAuthn(email);

    if (result?.success && result.token && result.user) {
      // WebAuthn login başarılı - token ve user'ı kaydet
      const expiresAt = Date.now() + TOKEN_CONFIG.EXPIRY_SECONDS * 1000;
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(result.user));
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, result.token);
      localStorage.setItem(STORAGE_KEYS.TOKEN_EXPIRES_AT, String(expiresAt));

      // Auth event dispatch (cross-tab sync)
      localStorage.setItem(STORAGE_KEYS.AUTH_EVENT, `AUTH_SUCCESS:${Date.now()}`);

      // Redirect
      const dashboardPath = getDashboardPath(result.user.userType);
      navigate(dashboardPath, { replace: true });
      // Page will reload and AuthContext will pick up from storage
      window.location.href = dashboardPath;
    } else if (!result?.success) {
      setRootError(result?.message || webAuthnError || 'Biyometrik doğrulama başarısız.');
    }
  };

  // Form submit handler
  const onSubmit = async (data: LoginFormData) => {
    setRootError(null);
    clearWebAuthnError();
    setWebAuthnStep(false);

    try {
      const response = await login({
        email: data.email,
        password: data.password,
        deviceFingerprint: fingerprint || undefined,
        deviceName: navigator.userAgent.slice(0, 100),
      });

      if (!response.success) {
        // WebAuthn doğrulama gerekiyor
        if (response.webAuthnRequired) {
          setWebAuthnEmail(data.email);
          setWebAuthnStep(true);
          // Otomatik olarak WebAuthn doğrulamayı başlat
          handleWebAuthnLogin(data.email);
          return;
        }

        // Handle device-related errors
        if (response.errorCode === 'DEVICE_REQUIRED' || response.errorCode === 'NO_ACTIVE_DEVICE') {
          navigate('/device-binding', {
            state: { email: data.email, password: data.password },
          });
          return;
        }

        if (response.errorCode === 'DEVICE_MISMATCH') {
          setDeviceChangeAllowed(response.deviceChangeAllowed ?? false);
          setShowDeviceMismatch(true);
          return;
        }

        // General error
        setRootError(response.message || 'Giriş başarısız. Lütfen bilgilerinizi kontrol edin.');
      }
      // Success case is handled by AuthContext (redirect)
    } catch (error) {
      const errorMessage = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Giriş sırasında bir hata oluştu. Lütfen tekrar deneyin.',
      });
      setRootError(errorMessage);
    }
  };

  const displayError = rootError || (webAuthnStep ? webAuthnError : null);

  return (
    <>
      {/* Form */}
      <form
        onSubmit={handleSubmit((data) => onSubmit(data))}
        className="space-y-5"
        aria-label="Giriş formu"
      >
        {/* Header */}
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold text-white">Giriş Yap</h2>
          <p className="text-white/60 text-sm mt-1">Hesabınıza giriş yapın</p>
        </div>

        {/* WebAuthn Step Indicator */}
        {webAuthnStep && (
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3 }}
            className="p-4 rounded-xl bg-mtu-turquoise-500/10 border border-mtu-turquoise-500/20"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
                {webAuthnLoading ? (
                  <Loader2 className={`w-5 h-5 text-mtu-turquoise-400 ${reducedMotion ? '' : 'animate-spin'}`} aria-hidden="true" />
                ) : (
                  <Fingerprint className="w-5 h-5 text-mtu-turquoise-400" aria-hidden="true" />
                )}
              </div>
              <div className="flex-1">
                <h3 className="text-white font-medium text-sm">Biyometrik Doğrulama</h3>
                <p className="text-white/50 text-xs mt-0.5">
                  {webAuthnLoading
                    ? 'Biyometrik doğrulama bekleniyor...'
                    : 'Cihazınızın biyometrik doğrulamasını kullanarak giriş yapın.'}
                </p>
              </div>
            </div>

            {/* WebAuthn retry button */}
            {!webAuthnLoading && (
              <div className="flex gap-2 mt-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  fullWidth
                  onClick={() => handleWebAuthnLogin(webAuthnEmail)}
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
                    clearWebAuthnError();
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
            className="p-3 rounded-xl bg-red-500/10 border border-red-500/20"
            role="alert"
            aria-live="polite"
          >
            <p className="text-red-400 text-sm text-center flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4" aria-hidden="true" />
              {displayError}
            </p>
          </motion.div>
        )}

        {/* Email Input */}
        <Input
          variant="glass"
          label="E-posta"
          type="email"
          leftIcon={Mail}
          placeholder="ornek@ozal.edu.tr"
          error={errors.email?.message}
          disabled={webAuthnStep}
          {...register('email')}
        />

        {/* Password Input */}
        <Input
          variant="glass"
          label="Şifre"
          type="password"
          placeholder="Şifrenizi girin"
          error={errors.password?.message}
          disabled={webAuthnStep}
          {...register('password')}
        />

        {/* Remember Me & Forgot Password */}
        <div className="flex items-center justify-between">
          <Checkbox
            variant="glass"
            label="Beni hatırla"
            checked={rememberMe}
            {...register('rememberMe')}
          />

          <Link
            to="/forgot-password"
            className="text-sm text-mtu-turquoise-400 hover:text-mtu-turquoise-300 hover:underline transition-colors"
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
        <p className="text-center text-white/60 text-sm">
          Hesabınız yok mu?{' '}
          <Link
            to="/register"
            className="text-mtu-turquoise-400 hover:text-mtu-turquoise-300 hover:underline transition-colors font-medium"
          >
            Kayıt Ol
          </Link>
        </p>

        {/* Device Change Link */}
        <div className="flex items-center justify-center gap-2 pt-1">
          <Smartphone className="w-3.5 h-3.5 text-amber-400/60" aria-hidden="true" />
          <Link
            to="/device-change-request"
            className="text-amber-400/80 hover:text-amber-300 text-xs hover:underline transition-colors"
          >
            Cihaz Değişiklik Talebi
          </Link>
        </div>
      </form>

      {/* Device Mismatch Modal */}
      <DeviceMismatchModal
        isOpen={showDeviceMismatch}
        onClose={() => setShowDeviceMismatch(false)}
        deviceChangeAllowed={deviceChangeAllowed}
        email={watch('email')}
      />
    </>
  );
}
