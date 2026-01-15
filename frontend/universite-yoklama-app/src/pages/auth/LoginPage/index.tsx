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

// Utils
import { loginSchema, type LoginFormData } from '@/utils/validators';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading: authLoading } = useAuth();
  const { fingerprint } = useDeviceFingerprint();

  // Form state
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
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
    } catch {
      setRootError('Bir hata oluştu. Lütfen tekrar deneyin.');
    }
  };

  return (
    <>
      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Header */}
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold text-white">Giriş Yap</h2>
          <p className="text-white/60 text-sm mt-1">Hesabınıza giriş yapın</p>
        </div>

        {/* Root Error */}
        {rootError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3 rounded-xl bg-red-500/10 border border-red-500/20"
          >
            <p className="text-red-400 text-sm text-center flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4" />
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
