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

// Components
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { OTPInput } from '@/components/auth/OTPInput';

// Hooks
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Utils
import { cn } from '@/utils/cn';
import { handleApiError } from '@/utils/errorHandler';

// API
import { authApi } from '@/services/api/authApi';

// ════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ════════════════════════════════════════════════════════════════════════════
const RESEND_COOLDOWN = 60;

// ════════════════════════════════════════════════════════════════════════════
// DEVICE CHANGE REQUEST PAGE - 3 Step Flow
// Step 1: Email doğrulama kodu gönder
// Step 2: OTP kodu doğrula
// Step 3: Cihaz değişiklik talebi oluştur
// ════════════════════════════════════════════════════════════════════════════

export default function DeviceChangeRequestPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  // Accessibility: Reduced motion preference
  const reducedMotion = usePrefersReducedMotion();

  // Pre-fill email from navigation state (DeviceMismatchModal)
  const prefillEmail = (location.state as { email?: string })?.email || '';

  // Step state (1: email, 2: OTP, 3: form)
  const [step, setStep] = useState<1 | 2 | 3>(prefillEmail ? 1 : 1);
  const [direction, setDirection] = useState(0);

  // Form state
  const [email, setEmail] = useState(prefillEmail);
  const [verifiedToken, setVerifiedToken] = useState('');
  const [reason, setReason] = useState('');
  const [document, setDocument] = useState<File | null>(null);
  const [documentError, setDocumentError] = useState('');

  // Error state
  const [emailError, setEmailError] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [apiError, setApiError] = useState<string | null>(null);

  // Loading states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  // Success state
  const [isSuccess, setIsSuccess] = useState(false);

  // Resend countdown
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const [canResend, setCanResend] = useState(false);

  // Animation variants
  const slideVariants = {
    enter: (dir: number) =>
      reducedMotion ? { opacity: 0 } : { x: dir > 0 ? 100 : -100, opacity: 0 },
    center: reducedMotion ? { opacity: 1 } : { x: 0, opacity: 1 },
    exit: (dir: number) =>
      reducedMotion ? { opacity: 0 } : { x: dir < 0 ? 100 : -100, opacity: 0 },
  };

  // Countdown effect
  useEffect(() => {
  
    if (step === 2 && countdown > 0) {
      const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      setCanResend(true);
    }
  }, [step, countdown]);

  // Mask email for display
  const maskedEmail = email.replace(
    /(.{2})(.*)(@.*)/,
    (_, first, middle, domain) => first + '*'.repeat(Math.min(middle.length, 5)) + domain
  );

  // ─── Step 1: Send Code ───────────────────────────────────────────────
  const handleSendCode = async () => {
  
    // Validate email
    if (!email.trim()) {
      setEmailError('E-posta adresi gereklidir');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Geçerli bir e-posta adresi giriniz');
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

  // ─── Step 2: Verify Code ─────────────────────────────────────────────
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
        setDirection(1);
        setStep(3);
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

  // ─── Resend Code ─────────────────────────────────────────────────────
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

  // ─── File helpers ───────────────────────────────────────────────────
  const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.pdf', '.doc', '.docx'];
  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

  const handleFileSelect = (file: File | null) => {
  
    setDocumentError('');
    if (!file) {
      setDocument(null);
      return;
    }
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setDocumentError('Desteklenen formatlar: JPG, PNG, PDF, DOC, DOCX');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setDocumentError('Dosya boyutu en fazla 10MB olabilir');
      return;
    }
    setDocument(file);
  };

  // ─── Step 3: Submit Request ──────────────────────────────────────────
  const handleSubmitRequest = async () => {
  
    // Validate reason
    if (!reason.trim() || reason.trim().length < 10) {
      setReasonError('Sebep en az 10 karakter olmalıdır');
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
        setApiError(response.message || 'Talep gönderilemedi.');
      }
    } catch (error: unknown) {
      const message = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Bir hata oluştu. Lütfen tekrar deneyin.',
      });
      setApiError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ─── Back Handler ────────────────────────────────────────────────────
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

  // ═══════════════════════════════════════════════════════════════════════
  // SUCCESS STATE
  // ═══════════════════════════════════════════════════════════════════════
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
            Talep Gönderildi!
          </motion.h2>

          <motion.p
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3, delay: reducedMotion ? 0 : 0.4 }}
            className="text-mtu-navy-400 mb-6 leading-relaxed"
          >
            Cihaz değişiklik talebiniz başarıyla gönderildi. Yöneticiniz onayladığında e-posta ile
            bilgilendirileceksiniz.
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
              aria-label="Giriş sayfasına dön"
            >
              Giriş Sayfasına Dön
            </Button>
          </motion.div>
        </div>
      </motion.div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // MAIN FORM (3 Steps)
  // ═══════════════════════════════════════════════════════════════════════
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
              <span>{t('auth.loginButton')}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-1 text-mtu-navy-400 hover:text-mtu-navy-700 transition-colors text-sm"
              aria-label="Önceki adıma geri dön"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{t('common.back')}</span>
            </button>
          )}

          <span className="text-mtu-gray-400 text-sm">{step}/3</span>
        </div>

        {/* Progress Indicator */}
        <div className="mb-4">
          <progress
            value={step}
            max={3}
            aria-label={`Cihaz değişiklik ilerlemesi: Adım ${step} / 3`}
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

        {/* Title */}
        <div className="text-center">
          <h2 className="text-xl font-bold text-mtu-navy-800">
            {step === 1
              ? 'Cihaz Değişiklik Talebi'
              : step === 2
                ? 'Kodu Doğrula'
                : 'Talep Oluştur'}
          </h2>
          <p className="text-mtu-navy-400 text-sm mt-1">
            {step === 1
              ? 'Kimliğinizi doğrulamak için e-posta adresinizi girin'
              : step === 2
                ? 'E-postanıza gönderilen 6 haneli kodu girin'
                : 'Cihaz değişiklik sebebinizi belirtin'}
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
          transition={
            reducedMotion
              ? { duration: 0 }
              : {
                  x: { type: 'spring', stiffness: 300, damping: 30 },
                  opacity: { duration: 0.2 },
                }
          }
        >
          {/* ═══════ STEP 1: EMAIL ═══════ */}
          {step === 1 && (
            <div className="space-y-4">
              {/* Info Box */}
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-amber-700 text-sm leading-relaxed">
                    Güvenliğiniz için kimliğinizi e-posta ile doğrulamanız gerekmektedir. Kayıtlı
                    e-posta adresinize 6 haneli doğrulama kodu gönderilecektir.
                  </p>
                </div>
              </div>

              {/* Email Input */}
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

              {/* Submit Button */}
              <Button
                type="button"
                variant="secondary"
                fullWidth
                size="lg"
                onClick={handleSendCode}
                isLoading={isSubmitting}
                loadingText="Gönderiliyor..."
              >
                Doğrulama Kodu Gönder
              </Button>
            </div>
          )}

          {/* ═══════ STEP 2: OTP ═══════ */}
          {step === 2 && (
            <div className="space-y-6">
              {/* Email Info */}
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-100 mb-4">
                  <Mail className="w-8 h-8 text-amber-600" aria-hidden="true" />
                </div>
                <p className="text-mtu-navy-600 text-sm">
                  <span className="font-medium text-amber-600">{maskedEmail}</span>
                  <br />
                  adresine doğrulama kodu gönderdik.
                </p>
              </div>

              {/* OTP Input */}
              <OTPInput
                length={6}
                onComplete={handleVerifyCode}
                error={!!apiError}
                isLoading={isVerifying}
                autoSubmit
                variant="light"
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

          {/* ═══════ STEP 3: FORM ═══════ */}
          {step === 3 && (
            <div className="space-y-5">
              {/* Reason */}
              <div>
                <label className="block text-mtu-navy-600 text-sm font-medium mb-2">
                  Değişiklik Sebebi <span className="text-red-600">*</span>
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => {
  
                    setReason(e.target.value);
                    if (reasonError) setReasonError('');
                  }}
                  rows={4}
                  placeholder="Neden cihaz değiştirmeniz gerekiyor? (En az 10 karakter)"
                  disabled={isSubmitting}
                  aria-label="Değişiklik sebebi"
                  className={cn(
                    'w-full px-4 py-3 rounded-xl resize-none',
                    'bg-white/70 border text-mtu-navy-800 placeholder:text-mtu-gray-400',
                    'focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500 focus:border-transparent',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    'transition-all duration-200',
                    reasonError ? 'border-red-400' : 'border-mtu-navy-200/30'
                  )}
                />
                {reasonError && (
                  <motion.p
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -5 }}
                    animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.2 }}
                    className="mt-1.5 text-red-600 text-xs flex items-center gap-1"
                    role="alert"
                  >
                    <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    {reasonError}
                  </motion.p>
                )}
              </div>

              {/* Document Upload (Optional) */}
              <div>
                <label className="block text-mtu-navy-600 text-sm font-medium mb-2">
                  Belge Yükle <span className="text-mtu-gray-400">(Opsiyonel)</span>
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
                        Dosya seçmek için tıklayın
                      </p>
                      <p className="text-mtu-gray-400 text-xs mt-1">
                        JPG, PNG, PDF, DOC, DOCX — Maks 10MB
                      </p>
                    </div>
                    <input
                      type="file"
                      className="hidden"
                      accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                      onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
                      disabled={isSubmitting}
                      aria-label="Belge dosyası seç"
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
                      aria-label="Dosyayı kaldır"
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

              {/* Submit Button */}
              <Button
                type="button"
                variant="primary"
                fullWidth
                size="lg"
                onClick={handleSubmitRequest}
                isLoading={isSubmitting}
                loadingText="Gönderiliyor..."
                rightIcon={Send}
              >
                Talep Gönder
              </Button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Login Link - Only on step 1 */}
      {step === 1 && (
        <p className="text-center text-mtu-navy-400 text-sm mt-6">
          Giriş sayfasına dönmek ister misiniz?{' '}
          <Link
            to="/login"
            className="text-amber-600 hover:text-amber-500 hover:underline transition-colors font-medium"
          >
            Giriş Yap
          </Link>
        </p>
      )}
    </div>
  );
}
