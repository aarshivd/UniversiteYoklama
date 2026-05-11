'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Send,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Mail,
  RefreshCw,
  Shield,
  Upload,
  FileText,
  X,
} from 'lucide-react';

import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Textarea } from '@/components/atoms/Textarea';
import { OTPInput } from '@/components/auth/OTPInput';

import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

import { cn } from '@/utils/cn';
import { handleApiError } from '@/utils/errorHandler';

import { authApi } from '@/services/api/authApi';

const RESEND_COOLDOWN = 60;


export default function DeviceChangeRequestPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const reducedMotion = usePrefersReducedMotion();

  const prefillEmail = (location.state as { email?: string })?.email || '';

  const [step, setStep] = useState<1 | 2 | 3>(prefillEmail ? 1 : 1);
  const [direction, setDirection] = useState(0);

  const [email, setEmail] = useState(prefillEmail);
  const [verifiedToken, setVerifiedToken] = useState('');
  const [reason, setReason] = useState('');
  const [document, setDocument] = useState<File | null>(null);
  const [documentError, setDocumentError] = useState('');
  const [quota, setQuota] = useState<{
    requestsThisSemester: number;
    maxRequestsPerSemester: number;
    remaining: number;
    canCreateRequest: boolean;
    currentSemesterName?: string;
  } | null>(null);

  const [emailError, setEmailError] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [apiError, setApiError] = useState<string | null>(null);
  const [otpResetSignal, setOtpResetSignal] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const [isSuccess, setIsSuccess] = useState(false);

  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const [canResend, setCanResend] = useState(false);

  const slideVariants = {
    enter: (dir: number) =>
      reducedMotion ? { opacity: 0 } : { x: dir > 0 ? 100 : -100, opacity: 0 },
    center: reducedMotion ? { opacity: 1 } : { x: 0, opacity: 1 },
    exit: (dir: number) =>
      reducedMotion ? { opacity: 0 } : { x: dir < 0 ? 100 : -100, opacity: 0 },
  };

  useEffect(() => {
  
    if (step === 2 && countdown > 0) {
      const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      setCanResend(true);
    }
  }, [step, countdown]);

  const maskedEmail = email.replace(
    /(.{2})(.*)(@.*)/,
    (_, first, middle, domain) => first + '*'.repeat(Math.min(middle.length, 5)) + domain
  );

  const handleSendCode = async () => {
  
    if (!email.trim()) {
      setEmailError(t('auth.emailRequired'));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError(t('auth.emailInvalid'));
      return;
    }

    setApiError(null);
    setEmailError('');
    setIsSubmitting(true);

    try {
      const response = await authApi.sendDeviceChangeCode({ email });

      if (response.success) {
        setDirection(1);
        setStep(2);
        setCountdown(RESEND_COOLDOWN);
        setCanResend(false);
      } else {
        setApiError(response.message || t('auth.codeSendFailed'));
      }
    } catch (error: unknown) {
      const message = handleApiError(error, {
        showToast: false,
        defaultMessage: t('auth.codeSendFailedRetry'),
      });
      setApiError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyCode = async (code: string) => {
  
    setApiError(null);
    setIsVerifying(true);

    try {
      const response = await authApi.verifyDeviceChangeCode({
        email,
        verificationCode: code,
      });

      if (response.success && response.verifiedToken) {
        setVerifiedToken(response.verifiedToken);
        if (response.quota) {
          setQuota(response.quota);
        }
        setDirection(1);
        setStep(3);
      } else {
        setApiError(response.message || t('auth.codeVerifyFailed'));
        setOtpResetSignal((s) => s + 1);
      }
    } catch (error: unknown) {
      const message = handleApiError(error, {
        showToast: false,
        defaultMessage: t('auth.codeVerifyFailed'),
      });
      setApiError(message);
      setOtpResetSignal((s) => s + 1);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
  
    if (!canResend || isResending) return;

    setApiError(null);
    setIsResending(true);

    try {
      const response = await authApi.sendDeviceChangeCode({ email });

      if (response.success) {
        setCountdown(RESEND_COOLDOWN);
        setCanResend(false);
      } else {
        setApiError(response.message || t('auth.codeSendFailed'));
      }
    } catch (error: unknown) {
      const message = handleApiError(error, {
        showToast: false,
        defaultMessage: t('auth.codeSendFailedRetry'),
      });
      setApiError(message);
    } finally {
      setIsResending(false);
    }
  };

  const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.pdf', '.doc', '.docx'];
  const MAX_FILE_SIZE = 10 * 1024 * 1024;

  const handleFileSelect = (file: File | null) => {
  
    setDocumentError('');
    if (!file) {
      setDocument(null);
      return;
    }
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setDocumentError(t('auth.fileFormatError'));
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setDocumentError(t('auth.fileSizeError'));
      return;
    }
    setDocument(file);
  };

  const handleSubmitRequest = async () => {
  
    if (!reason.trim() || reason.trim().length < 10) {
      setReasonError(t('auth.reasonMinLength'));
      return;
    }

    setApiError(null);
    setReasonError('');
    setIsSubmitting(true);

    try {
      const response = await authApi.submitDeviceChangeRequest({
        email,
        verifiedToken,
        reason,
        document: document || undefined,
      });

      if (response.success) {
        setIsSuccess(true);
      } else {
        setApiError(response.message || t('auth.requestSendFailed'));
      }
    } catch (error: unknown) {
      const message = handleApiError(error, {
        showToast: false,
        defaultMessage: t('auth.genericError'),
      });
      setApiError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
  
    if (step === 2) {
      setDirection(-1);
      setStep(1);
      setApiError(null);
    } else if (step === 3) {
      setDirection(-1);
      setStep(2);
      setApiError(null);
      setCountdown(0);
      setCanResend(true);
    }
  };

  if (isSuccess) {
    return (
      <motion.div
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
        animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
        transition={{ duration: reducedMotion ? 0 : 0.3 }}
        className="w-full max-w-md mx-auto"
      >
        <div className="backdrop-blur-xl bg-white/70 border border-mtu-navy-200/30 rounded-3xl p-8 text-center shadow-2xl">
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { scale: 0 }}
            animate={reducedMotion ? { opacity: 1 } : { scale: 1 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { type: 'spring', delay: 0.2, stiffness: 200, damping: 15 }
            }
            className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6"
          >
            <CheckCircle2 className="w-10 h-10 text-emerald-600" aria-hidden="true" />
          </motion.div>

          <motion.h2
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3, delay: reducedMotion ? 0 : 0.3 }}
            className="text-2xl font-bold text-mtu-navy-800 mb-3"
            role="status"
          >
            {t('auth.requestSent')}
          </motion.h2>

          <motion.p
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3, delay: reducedMotion ? 0 : 0.4 }}
            className="text-mtu-navy-400 mb-6 leading-relaxed"
          >
            {t('auth.requestSentDesc')}
          </motion.p>

          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3, delay: reducedMotion ? 0 : 0.5 }}
          >
            <Button
              variant="secondary"
              onClick={() => navigate('/login')}
              className="w-full"
              leftIcon={ArrowLeft}
              aria-label={t('auth.goToLoginPage')}
            >
              {t('auth.goToLoginPage')}
            </Button>
          </motion.div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="w-full">
      {}
      <div className="mb-6">
        {}
        <div className="flex items-center justify-between mb-4">
          {step === 1 ? (
            <Link
              to="/login"
              className="flex items-center gap-1 text-mtu-navy-400 hover:text-mtu-navy-700 transition-colors text-sm"
              aria-label={t('auth.backToLogin')}
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{t('auth.loginButton')}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-1 text-mtu-navy-400 hover:text-mtu-navy-700 transition-colors text-sm"
              aria-label={t('auth.prevStepBack')}
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{t('common.back')}</span>
            </button>
          )}

          <span className="text-mtu-gray-400 text-sm">{step}/3</span>
        </div>

        {}
        <div className="mb-4">
          <progress
            value={step}
            max={3}
            aria-label={t('auth.deviceChangeProgress', { step: step, total: 3 })}
            className="sr-only"
          />
          <div className="flex items-center justify-center gap-2" aria-hidden="true">
            {[1, 2, 3].map((s) => {
  
              const isActive = step === s;
              const stepScale = isActive && !reducedMotion ? 1.2 : 1;

              return (
                <motion.div
                  key={s}
                  className={cn(
                    'w-2.5 h-2.5 rounded-full transition-all duration-300',
                    step >= s
                      ? 'bg-amber-500 shadow-lg shadow-amber-500/50'
                      : 'bg-mtu-navy-200/40'
                  )}
                  animate={{ scale: stepScale }}
                  transition={{ duration: reducedMotion ? 0 : 0.2 }}
                />
              );
            })}
          </div>
        </div>

        {}
        <div className="text-center">
          <h2 className="text-xl font-bold text-mtu-navy-800">
            {step === 1
              ? t('auth.deviceChangeRequest')
              : step === 2
                ? t('auth.verifyCode')
                : t('auth.createRequest')}
          </h2>
          <p className="text-mtu-navy-400 text-sm mt-1">
            {step === 1
              ? t('auth.verifyIdentityDesc')
              : step === 2
                ? t('auth.enterOtpDesc')
                : t('auth.enterChangeReasonDesc')}
          </p>
        </div>
      </div>

      {}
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

      {}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={step}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={
            reducedMotion
              ? { duration: 0 }
              : {
                  x: { type: 'spring', stiffness: 300, damping: 30 },
                  opacity: { duration: 0.2 },
                }
          }
        >
          {}
          {step === 1 && (
            <div className="space-y-4">
              {}
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-amber-700 text-sm leading-relaxed">
                    {t('auth.securityVerificationInfo')}
                  </p>
                </div>
              </div>

              {}
              <Input
                variant="glass-light"
                label={t('auth.email')}
                type="email"
                leftIcon={Mail}
                placeholder="ornek@ozal.edu.tr"
                value={email}
                onChange={(e) => {
  
                  setEmail(e.target.value);
                  if (emailError) setEmailError('');
                }}
                error={emailError}
              />

              {}
              <Button
                type="button"
                variant="secondary"
                fullWidth
                size="lg"
                onClick={handleSendCode}
                isLoading={isSubmitting}
                loadingText={t('auth.sending')}
              >
                {t('auth.sendVerificationCode')}
              </Button>
            </div>
          )}

          {}
          {step === 2 && (
            <div className="space-y-6">
              {}
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-100 mb-4">
                  <Mail className="w-8 h-8 text-amber-600" aria-hidden="true" />
                </div>
                <p className="text-mtu-navy-600 text-sm">
                  <span className="font-medium text-amber-600">{maskedEmail}</span>
                  <br />
                  {t('auth.codeSentToEmail')}
                </p>
              </div>

              {}
              <OTPInput
                length={6}
                onComplete={handleVerifyCode}
                error={!!apiError}
                isLoading={isVerifying}
                autoSubmit
                variant="light"
                aria-label={t('auth.codeHint')}
                resetSignal={otpResetSignal}
              />

              {}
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
            </div>
          )}

          {}
          {step === 3 && (
            <div className="space-y-5">
              {}
              {quota && (
                <div
                  className={cn(
                    'p-3 rounded-xl border text-sm',
                    quota.canCreateRequest
                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                      : 'bg-red-50 border-red-200 text-red-700'
                  )}
                  role="status"
                  aria-live="polite"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="flex-1">
                      <div className="font-medium">
                        Talep kotası
                        {quota.currentSemesterName ? ` — ${quota.currentSemesterName}` : ''}
                      </div>
                      <div>
                        {quota.requestsThisSemester}/{quota.maxRequestsPerSemester} kullanıldı
                      </div>
                      {!quota.canCreateRequest && (
                        <div className="mt-1 font-medium">
                          Bu dönem yeni talep oluşturamazsınız.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {}
              <div>
                <Textarea
                  label={`${t('auth.changeReason')} *`}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (reasonError) setReasonError('');
                  }}
                  rows={4}
                  placeholder={t('auth.changeReasonPlaceholder')}
                  disabled={isSubmitting}
                  error={reasonError}
                  aria-label={t('auth.changeReason')}
                />
              </div>

              {}
              <div>
                <label className="block text-mtu-navy-600 text-sm font-medium mb-2">
                  {t('auth.uploadDocument')} <span className="text-mtu-gray-400">({t('common.optional')})</span>
                </label>

                {!document ? (
                  <label
                    className={cn(
                      'flex flex-col items-center justify-center gap-3 p-6 rounded-xl cursor-pointer',
                      'bg-white/50 border-2 border-dashed transition-all duration-200',
                      'hover:bg-white/70 hover:border-mtu-turquoise-400/60',
                      documentError ? 'border-red-400' : 'border-mtu-navy-200/30',
                      isSubmitting && 'pointer-events-none opacity-50'
                    )}
                  >
                    <div className="w-12 h-12 rounded-xl bg-mtu-turquoise-100 flex items-center justify-center">
                      <Upload className="w-6 h-6 text-mtu-turquoise-500" aria-hidden="true" />
                    </div>
                    <div className="text-center">
                      <p className="text-mtu-navy-500 text-sm">
                        {t('auth.clickToSelectFile')}
                      </p>
                      <p className="text-mtu-gray-400 text-xs mt-1">
                        {t('auth.allowedFormatsHint')}
                      </p>
                    </div>
                    <input
                      type="file"
                      className="hidden"
                      accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                      onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
                      disabled={isSubmitting}
                      aria-label={t('auth.selectDocumentFile')}
                    />
                  </label>
                ) : (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-white/60 border border-mtu-navy-200/30">
                    <div className="w-10 h-10 rounded-lg bg-mtu-turquoise-100 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5 text-mtu-turquoise-500" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-mtu-navy-600 text-sm truncate">{document.name}</p>
                      <p className="text-mtu-gray-400 text-xs">
                        {(document.size / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDocument(null)}
                      disabled={isSubmitting}
                      className="p-1.5 rounded-lg hover:bg-white/80 transition-colors text-mtu-gray-400 hover:text-red-400"
                      aria-label={t('auth.removeFile')}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {documentError && (
                  <motion.p
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -5 }}
                    animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.2 }}
                    className="mt-1.5 text-red-600 text-xs flex items-center gap-1"
                    role="alert"
                  >
                    <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    {documentError}
                  </motion.p>
                )}
              </div>

              {}
              <Button
                type="button"
                variant="primary"
                fullWidth
                size="lg"
                onClick={handleSubmitRequest}
                isLoading={isSubmitting}
                loadingText={t('auth.sending')}
                rightIcon={Send}
                disabled={isSubmitting || (quota !== null && !quota.canCreateRequest)}
              >
                {t('auth.sendRequest')}
              </Button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {}
      {step === 1 && (
        <p className="text-center text-mtu-navy-400 text-sm mt-6">
          {t('auth.wantToGoToLogin')}{' '}
          <Link
            to="/login"
            className="text-amber-600 hover:text-amber-500 hover:underline transition-colors font-medium"
          >
            {t('auth.loginButton')}
          </Link>
        </p>
      )}
    </div>
  );
}

