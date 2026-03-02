'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck, ArrowLeft, AlertCircle, KeyRound } from 'lucide-react';

// Components
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { PasswordStrength } from '@/components/atoms/PasswordStrength';

// Context
import { useAuth } from '@/contexts/AuthContext';

// Hooks
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Utils
import { handleApiError } from '@/utils/errorHandler';

// ============================================================================
// TYPES
// ============================================================================
interface LocationState {
  email: string;
  verificationCode: string;
}

// ============================================================================
// COMPONENT
// ============================================================================
export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { resetPassword, isLoading } = useAuth();

  // Accessibility: Reduced motion preference
  const reducedMotion = usePrefersReducedMotion();

  // Get state from navigation
  const state = location.state as LocationState | null;

  // Redirect if no state
  useEffect(() => {
    if (!state?.email || !state?.verificationCode) {
      navigate('/forgot-password', { replace: true });
    }
  }, [state, navigate]);

  // Form state
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Error state
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  // Loading state
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!password) {
      newErrors.password = 'Şifre gereklidir';
    } else if (password.length < 6) {
      newErrors.password = 'Şifre en az 6 karakter olmalıdır';
    } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      newErrors.password = 'Şifre en az bir büyük harf, bir küçük harf ve bir rakam içermelidir';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Şifre tekrarı gereklidir';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Şifreler eşleşmiyor';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle submit
  const handleSubmit = async () => {
    if (!validateForm() || !state) return;

    setApiError(null);
    setIsSubmitting(true);

    try {
      const response = await resetPassword({
        email: state.email,
        verificationCode: state.verificationCode,
        newPassword: password,
      });

      if (!response.success) {
        setApiError(response.message || 'Şifre değiştirilemedi.');
      } else {
        // Redirect to login page — user must login manually
        navigate('/login', { state: { passwordResetSuccess: true }, replace: true });
      }
    } catch (error: unknown) {
      const message = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Şifre değiştirilemedi. Lütfen tekrar deneyin.',
      });
      setApiError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!state) {
    return null;
  }

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-6">
        {/* Back Link */}
        <Link
          to="/forgot-password"
          className="flex items-center gap-1 text-mtu-navy-400 hover:text-mtu-navy-700 transition-colors text-sm mb-4"
          aria-label="Şifremi unuttum sayfasına geri dön"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Geri</span>
        </Link>

        {/* Title */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-mtu-turquoise-100 mb-4">
            <KeyRound className="w-8 h-8 text-mtu-turquoise-600" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-800">Yeni Şifre Belirle</h2>
          <p className="text-mtu-navy-400 text-sm mt-1">
            Hesabınız için yeni bir şifre oluşturun
          </p>
        </div>
      </div>

      {/* API Error */}
      {apiError && (
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
          className="p-3 rounded-xl bg-red-50 border border-red-200 mb-4"
          role="alert"
          aria-live="polite"
        >
          <p className="text-red-600 text-sm text-center flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4" aria-hidden="true" />
            {apiError}
          </p>
        </motion.div>
      )}

      {/* Form */}
      <div className="space-y-4">
        {/* Password Input */}
        <Input
          variant="glass-light"
          type="password"
          label="Yeni Şifre"
          leftIcon={Lock}
          placeholder="Yeni şifrenizi girin"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
          }}
          error={errors.password}
          aria-label="Yeni şifre"
          aria-describedby="password-requirements"
        />
        <div id="password-requirements" className="sr-only">
          Şifre en az 6 karakter, 1 büyük harf, 1 küçük harf ve 1 rakam içermelidir
        </div>

        {/* Password Strength Indicator */}
        {password && (
          <PasswordStrength
            password={password}
            variant="default"
            size="sm"
            showRequirements
            showStrengthBar
            showScore
          />
        )}

        {/* Confirm Password Input */}
        <Input
          variant="glass-light"
          type="password"
          label="Şifre Tekrar"
          leftIcon={ShieldCheck}
          placeholder="Şifrenizi tekrar girin"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: '' }));
          }}
          error={errors.confirmPassword}
          aria-label="Şifre tekrarı"
        />

        {/* Submit Button */}
        <Button
          type="button"
          variant="secondary"
          fullWidth
          size="lg"
          onClick={handleSubmit}
          isLoading={isSubmitting || isLoading}
          loadingText="Şifre değiştiriliyor..."
        >
          Şifreyi Değiştir
        </Button>
      </div>

      {/* Login Link */}
      <p className="text-center text-mtu-navy-400 text-sm mt-6">
        Şifrenizi hatırladınız mı?{' '}
        <Link
          to="/login"
          className="text-mtu-turquoise-600 hover:text-mtu-turquoise-500 hover:underline transition-colors font-medium"
        >
          Giriş Yap
        </Link>
      </p>
    </div>
  );
}
