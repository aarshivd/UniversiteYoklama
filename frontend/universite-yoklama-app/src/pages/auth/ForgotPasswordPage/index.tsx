'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft, AlertCircle, RefreshCw, Hash } from 'lucide-react';

// Components
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select, type SelectOption } from '@/components/atoms/Select';
import { OTPInput } from '@/components/auth/OTPInput';

// Context
import { useAuth } from '@/contexts/AuthContext';

// Hooks
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Utils
import { cn } from '@/utils/cn';
import { handleApiError } from '@/utils/errorHandler';

// ============================================================================
// TYPES
// ============================================================================
type UserType = 'Student' | 'Teacher' | 'Admin' | 'SuperAdmin' | 'AlfaAdmin';

// ============================================================================
// CONSTANTS
// ============================================================================
const RESEND_COOLDOWN = 60;

const userTypeOptions: SelectOption[] = [
  { value: 'Student', label: 'Öğrenci' },
  { value: 'Teacher', label: 'Öğretim Görevlisi' },
  { value: 'Admin', label: 'Admin' },
  { value: 'SuperAdmin', label: 'Süper Admin' },
  { value: 'AlfaAdmin', label: 'Alfa Admin' },
];

// ============================================================================
// COMPONENT
// ============================================================================
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { forgotPassword, verifyResetCode, isLoading } = useAuth();

  // Accessibility: Reduced motion preference
  const reducedMotion = usePrefersReducedMotion();

  // Dynamic animation variants based on reduced motion preference
  const slideVariants = {
    enter: (direction: number) => reducedMotion
      ? { opacity: 0 }
      : { x: direction > 0 ? 100 : -100, opacity: 0 },
    center: reducedMotion
      ? { opacity: 1 }
      : { x: 0, opacity: 1 },
    exit: (direction: number) => reducedMotion
      ? { opacity: 0 }
      : { x: direction < 0 ? 100 : -100, opacity: 0 },
  };

  // Step state
  const [step, setStep] = useState<1 | 2>(1);
  const [direction, setDirection] = useState(0);

  // Form state
  const [email, setEmail] = useState('');
  const [userType, setUserType] = useState<UserType | null>(null);
  const [studentNumber, setStudentNumber] = useState('');

  // Error state
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  // Loading states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  // Resend countdown
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const [canResend, setCanResend] = useState(false);

  // Countdown effect
  useEffect(() => {
    if (step === 2 && countdown > 0) {
      const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      setCanResend(true);
    }
  }, [step, countdown]);

  // Validate step 1
  const validateStep1 = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!email.trim()) {
      newErrors.email = 'E-posta adresi gereklidir';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Geçerli bir e-posta adresi giriniz';
    }

    if (!userType) {
      newErrors.userType = 'Kullanıcı tipi seçiniz';
    }

    if (userType === 'Student' && !studentNumber.trim()) {
      newErrors.studentNumber = 'Öğrenci numarası gereklidir';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle send code
  const handleSendCode = async () => {
    if (!validateStep1()) return;

    setApiError(null);
    setIsSubmitting(true);

    try {
      const response = await forgotPassword({
        email,
        userType: userType!,
        studentNumber: userType === 'Student' ? studentNumber : undefined,
      });

      if (response.success) {
        setDirection(1);
        setStep(2);
        setCountdown(RESEND_COOLDOWN);
        setCanResend(false);
      } else {
        setApiError(response.message || 'Kod gönderilemedi.');
      }
    } catch (error: unknown) {
      const message = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Kod gönderilemedi. Lütfen tekrar deneyin.',
      });
      setApiError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle verify code
  const handleVerifyCode = async (code: string) => {
    setApiError(null);
    setIsVerifying(true);

    try {
      const response = await verifyResetCode(email, code);

      if (response.success) {
        // Navigate to reset password page with state
        navigate('/reset-password', {
          state: {
            email,
            verificationCode: code,
          },
        });
      } else {
        setApiError(response.message || 'Kod doğrulanamadı.');
      }
    } catch (error: unknown) {
      const message = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Kod doğrulanamadı.',
      });
      setApiError(message);
    } finally {
      setIsVerifying(false);
    }
  };

  // Handle resend code
  const handleResend = async () => {
    if (!canResend || isResending) return;

    setApiError(null);
    setIsResending(true);

    try {
      const response = await forgotPassword({
        email,
        userType: userType!,
        studentNumber: userType === 'Student' ? studentNumber : undefined,
      });

      if (response.success) {
        setCountdown(RESEND_COOLDOWN);
        setCanResend(false);
      } else {
        setApiError(response.message || 'Kod gönderilemedi.');
      }
    } catch (error: unknown) {
      const message = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Kod gönderilemedi. Lütfen tekrar deneyin.',
      });
      setApiError(message);
    } finally {
      setIsResending(false);
    }
  };

  // Handle back
  const handleBack = () => {
    if (step === 2) {
      setDirection(-1);
      setStep(1);
      setApiError(null);
    }
  };

  // Mask email for display
  const maskedEmail = email.replace(
    /(.{2})(.*)(@.*)/,
    (_, first, middle, domain) => first + '*'.repeat(Math.min(middle.length, 5)) + domain
  );

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-6">
        {/* Back Link */}
        <div className="flex items-center justify-between mb-4">
          {step === 1 ? (
            <Link
              to="/login"
              className="flex items-center gap-1 text-mtu-navy-400 hover:text-mtu-navy-700 transition-colors text-sm"
              aria-label="Giriş sayfasına git"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Giriş Yap</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-1 text-mtu-navy-400 hover:text-mtu-navy-700 transition-colors text-sm"
              aria-label="Önceki adıma geri dön"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Geri</span>
            </button>
          )}

          <span className="text-mtu-gray-400 text-sm">{step}/2</span>
        </div>

        {/* Progress Indicator */}
        <div className="mb-4">
          <progress
            value={step}
            max={2}
            aria-label={`Şifre sıfırlama ilerlemesi: Adım ${step} / 2`}
            className="sr-only"
          />
          <div className="flex items-center justify-center gap-2" aria-hidden="true">
            {[1, 2].map((s) => {
              const isActive = step === s;
              const stepScale = isActive && !reducedMotion ? 1.2 : 1;

              return (
                <motion.div
                  key={s}
                  className={cn(
                    'w-2.5 h-2.5 rounded-full transition-all duration-300',
                    step >= s
                      ? 'bg-mtu-turquoise-500 shadow-lg shadow-mtu-turquoise-500/50'
                      : 'bg-mtu-navy-200/40'
                  )}
                  animate={{ scale: stepScale }}
                  transition={{ duration: reducedMotion ? 0 : 0.2 }}
                />
              );
            })}
          </div>
        </div>

        {/* Title */}
        <div className="text-center">
          <h2 className="text-xl font-bold text-mtu-navy-800">
            {step === 1 ? 'Şifremi Unuttum' : 'Kodu Doğrula'}
          </h2>
          <p className="text-mtu-navy-400 text-sm mt-1">
            {step === 1
              ? 'Şifre sıfırlama bağlantısı için bilgilerinizi girin'
              : 'E-postanıza gönderilen kodu girin'}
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

      {/* Step Content */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={step}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={reducedMotion
            ? { duration: 0 }
            : {
                x: { type: 'spring', stiffness: 300, damping: 30 },
                opacity: { duration: 0.2 },
              }
          }
        >
          {step === 1 ? (
            <div className="space-y-4">
              {/* Email Input */}
              <Input
                variant="glass-light"
                label="E-posta"
                type="email"
                leftIcon={Mail}
                placeholder="ornek@ozal.edu.tr"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                }}
                error={errors.email}
              />

              {/* User Type Select */}
              <Select
                variant="glass-light"
                label="Kullanıcı Tipi"
                options={userTypeOptions}
                value={userType || undefined}
                onChange={(value) => {
                  setUserType(value as UserType);
                  if (errors.userType) setErrors((prev) => ({ ...prev, userType: '' }));
                }}
                placeholder="Kullanıcı tipinizi seçin"
                error={errors.userType}
                aria-label="Kullanıcı tipi seçimi"
              />

              {/* Student Number - Only for Students */}
              {userType === 'Student' && (
                <motion.div
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  animate={reducedMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2 }}
                >
                  <Input
                    variant="glass-light"
                    label="Öğrenci Numarası"
                    leftIcon={Hash}
                    placeholder="Öğrenci numaranız"
                    value={studentNumber}
                    onChange={(e) => {
                      setStudentNumber(e.target.value);
                      if (errors.studentNumber) setErrors((prev) => ({ ...prev, studentNumber: '' }));
                    }}
                    error={errors.studentNumber}
                  />
                </motion.div>
              )}

              {/* Submit Button */}
              <Button
                type="button"
                variant="secondary"
                fullWidth
                size="lg"
                onClick={handleSendCode}
                isLoading={isSubmitting || isLoading}
                loadingText="Gönderiliyor..."
              >
                Kod Gönder
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Email Info */}
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-mtu-turquoise-100 mb-4">
                  <Mail className="w-8 h-8 text-mtu-turquoise-600" aria-hidden="true" />
                </div>
                <p className="text-mtu-navy-600 text-sm">
                  <span className="font-medium text-mtu-turquoise-600">{maskedEmail}</span>
                  <br />
                  adresine doğrulama kodu gönderdik.
                </p>
              </div>

              {/* OTP Input */}
              <OTPInput
                length={6}
                onComplete={handleVerifyCode}
                error={!!apiError}
                isLoading={isVerifying || isLoading}
                autoSubmit
                aria-label="6 haneli doğrulama kodu"
              />

              {/* Resend Code */}
              <div className="text-center">
                <p className="text-mtu-gray-500 text-sm mb-2">Kodu almadınız mı?</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  leftIcon={RefreshCw}
                  onClick={handleResend}
                  disabled={!canResend || isResending}
                  isLoading={isResending}
                  loadingText="Gönderiliyor..."
                  className="text-mtu-navy-400 hover:text-mtu-navy-700"
                >
                  {canResend ? 'Tekrar Gönder' : `Tekrar gönder (${countdown}s)`}
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Login Link - Only on step 1 */}
      {step === 1 && (
        <p className="text-center text-mtu-navy-400 text-sm mt-6">
          Şifrenizi hatırladınız mı?{' '}
          <Link
            to="/login"
            className="text-mtu-turquoise-600 hover:text-mtu-turquoise-500 hover:underline transition-colors font-medium"
          >
            Giriş Yap
          </Link>
        </p>
      )}
    </div>
  );
}
