'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, LogIn, AlertCircle } from 'lucide-react';

// Mevcut Atom Components
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Checkbox } from '@/components/atoms/Checkbox';

// Mevcut Auth Components
import { DeviceMismatchModal } from '@/components/auth/DeviceMismatchModal';

// Context & Hooks
import { useAuth } from '@/contexts/AuthContext';
import { useDeviceFingerprint } from '@/hooks/useDeviceFingerprint';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Utils
import { loginSchema, type LoginFormData } from '@/utils/validators';
import { handleApiError } from '@/utils/errorHandler';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading: authLoading } = useAuth();
  const { fingerprint } = useDeviceFingerprint();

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

  // Watch rememberMe for controlled checkbox
  const rememberMe = watch('rememberMe');

  // Form submit handler
  const onSubmit = async (data: LoginFormData) => {
    setRootError(null);

    try {
      const response = await login({
        email: data.email,
        password: data.password,
        deviceFingerprint: fingerprint || undefined,
        deviceName: navigator.userAgent.slice(0, 100),
      });

      if (!response.success) {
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

        {/* Root Error */}
        {rootError && (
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
              {rootError}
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
          {...register('email')}
        />

        {/* Password Input */}
        <Input
          variant="glass"
          label="Şifre"
          type="password"
          placeholder="Şifrenizi girin"
          error={errors.password?.message}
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
      </form>

      {/* Device Mismatch Modal */}
      <DeviceMismatchModal
        isOpen={showDeviceMismatch}
        onClose={() => setShowDeviceMismatch(false)}
        deviceChangeAllowed={deviceChangeAllowed}
      />
    </>
  );
}
