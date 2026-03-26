'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Mail, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';

// Components
import { Button } from '@/components/atoms/Button';
import { OTPInput } from '@/components/auth/OTPInput';

// Hooks
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// ============================================================================
// TYPES
// ============================================================================
interface VerificationStepProps {
  email: string;
  onVerify: (code: string) => Promise<{ success: boolean; message?: string }>;
  onResend: () => Promise<{ success: boolean; message?: string }>;
  onBack: () => void;
  isLoading?: boolean;
}

// ============================================================================
// CONSTANTS
// ============================================================================
const RESEND_COOLDOWN = 60; // seconds

// ============================================================================
// COMPONENT
// ============================================================================
export default function VerificationStep({
  email,
  onVerify,
  onResend,
  onBack,
  isLoading = false,
}: VerificationStepProps) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();

  // State
  const [_code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const [canResend, setCanResend] = useState(false);

  // Countdown timer for resend
  useEffect(() => {
  
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [countdown]);

  // Handle OTP complete
  const handleVerify = async (otpCode: string) => {
  
    setError(null);
    setSuccess(null);
    setIsVerifying(true);

    try {
      const result = await onVerify(otpCode);
      if (!result.success) {
        setError(result.message || t('auth.verificationFailed'));
      }
      // Success is handled by parent - redirect happens automatically
    } catch (err: unknown) {
      const message = (err as Error).message || t('common.error');
      setError(message);
    } finally {
      setIsVerifying(false);
    }
  };

  // Handle resend code
  const handleResend = async () => {
  
    if (!canResend || isResending) return;

    setError(null);
    setSuccess(null);
    setIsResending(true);

    try {
      const result = await onResend();
      if (result.success) {
        setSuccess(result.message || t('auth.resendCodeSent'));
        setCountdown(RESEND_COOLDOWN);
        setCanResend(false);
        setCode(''); // Reset _code state
      } else {
        setError(result.message || t('auth.codeSendFailed'));
      }
    } catch (err: unknown) {
      const message = (err as Error).message || t('common.error');
      setError(message);
    } finally {
      setIsResending(false);
    }
  };

  // Mask email for display
  const maskedEmail = email.replace(
    /(.{2})(.*)(@.*)/,
    (_, first, middle, domain) => first + '*'.repeat(Math.min(middle.length, 5)) + domain
  );

  return (
    <div className="space-y-6">
      {/* Email Info */}
      <motion.div
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
        animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.3 }}
        className="text-center"
      >
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-mtu-turquoise-100 mb-4">
          <Mail className="w-8 h-8 text-mtu-turquoise-600" aria-hidden="true" />
        </div>
        <p className="text-mtu-navy-600 text-sm">
          <span className="font-medium text-mtu-turquoise-600">{maskedEmail}</span>
          <br />
          {t('auth.codeSentToEmail')}
        </p>
      </motion.div>

      {/* Success Message */}
      {success && (
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
          className="p-3 rounded-xl bg-emerald-50 border border-emerald-200"
          role="status"
          aria-live="polite"
        >
          <p className="text-emerald-600 text-sm text-center flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            {success}
          </p>
        </motion.div>
      )}

      {/* Error Message */}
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

      {/* OTP Input */}
      <OTPInput
        length={6}
        onComplete={handleVerify}
        onChange={setCode}
        error={!!error}
        isLoading={isVerifying || isLoading}
        autoSubmit
        aria-label="6 haneli doğrulama kodu"
      />

      {/* Resend Code */}
      <div className="text-center">
        <p className="text-mtu-gray-500 text-sm mb-2">{t('auth.didntReceiveCode')}</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          leftIcon={RefreshCw}
          onClick={handleResend}
          disabled={!canResend || isResending}
          isLoading={isResending}
          loadingText={t('auth.sending')}
          className="text-mtu-navy-400 hover:text-mtu-navy-700"
        >
          {canResend ? t('auth.resendCode') : `${t('auth.resendCode')} (${countdown}s)`}
        </Button>
      </div>

      {/* Help Text */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reducedMotion ? 0 : 0.2, delay: reducedMotion ? 0 : 0.3 }}
        className="text-center"
      >
        <p className="text-mtu-gray-400 text-xs">
          {t('auth.checkSpamFolder')}
          <br />
          {t('auth.ifProblemContinues')}{' '}
          <button
            type="button"
            onClick={onBack}
            className="text-mtu-turquoise-600 hover:underline"
          >
            {t('auth.goBackAndCheck')}
          </button>
        </p>
      </motion.div>
    </div>
  );
}
