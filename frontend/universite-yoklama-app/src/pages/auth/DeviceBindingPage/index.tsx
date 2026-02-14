'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Smartphone, ArrowLeft, AlertCircle, Fingerprint, Loader2, ShieldCheck, CheckCircle2 } from 'lucide-react';

// Components
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Checkbox } from '@/components/atoms/Checkbox';

// Context & Hooks
import { useAuth } from '@/contexts/AuthContext';
import { useDeviceFingerprint } from '@/hooks/useDeviceFingerprint';
import { useWebAuthn } from '@/hooks/useWebAuthn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Utils
import { handleApiError } from '@/utils/errorHandler';

// ============================================================================
// TYPES
// ============================================================================
interface LocationState {
  email: string;
  password: string;
}

type BindingStep = 'fingerprint' | 'webauthn' | 'complete';

// ============================================================================
// COMPONENT
// ============================================================================
export default function DeviceBindingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, isLoading: authLoading } = useAuth();
  const { fingerprint, isLoading: fingerprintLoading } = useDeviceFingerprint();
  const {
    isSupported: webAuthnSupported,
    registerCredential,
    isLoading: webAuthnLoading,
    error: webAuthnError,
    clearError: clearWebAuthnError,
  } = useWebAuthn();

  // Accessibility: Reduced motion preference
  const reducedMotion = usePrefersReducedMotion();

  // Get state from navigation
  const state = location.state as LocationState | null;

  // Redirect if no state
  useEffect(() => {
    if (!state?.email || !state?.password) {
      navigate('/login', { replace: true });
    }
  }, [state, navigate]);

  // Form state
  const [deviceName, setDeviceName] = useState('');
  const [confirmBinding, setConfirmBinding] = useState(false);
  const [currentStep, setCurrentStep] = useState<BindingStep>('fingerprint');
  const [webAuthnRegistered, setWebAuthnRegistered] = useState(false);

  // Error state
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  // Loading state
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Set default device name from user agent
  useEffect(() => {
    const userAgent = navigator.userAgent;
    const browserMatch = userAgent.match(/(Chrome|Firefox|Safari|Edge|Opera|Brave)\/[\d.]+/);
    const osMatch = userAgent.match(/(Windows NT|Mac OS X|Linux|Android|iOS)[\s\d._]*/);

    const browser = browserMatch?.[1] ?? 'Tarayıcı';
    const os = osMatch?.[1]?.replace('NT', '').trim() ?? 'İşletim Sistemi';

    setDeviceName(`${browser} - ${os}`);
  }, []);

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!deviceName.trim()) {
      newErrors.deviceName = 'Cihaz adı gereklidir';
    } else if (deviceName.length > 200) {
      newErrors.deviceName = 'Cihaz adı en fazla 200 karakter olabilir';
    }

    if (!confirmBinding) {
      newErrors.confirmBinding = 'Cihaz bağlamayı onaylamalısınız';
    }

    if (!fingerprint) {
      newErrors.fingerprint = 'Cihaz parmak izi alınamadı. Lütfen sayfayı yenileyin.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Step 1: Fingerprint ile cihaz bağla (login)
  const handleFingerprintBinding = async () => {
    if (!validateForm() || !state || !fingerprint) return;

    setApiError(null);
    setIsSubmitting(true);

    try {
      const response = await login({
        email: state.email,
        password: state.password,
        deviceFingerprint: fingerprint,
        deviceName: deviceName.trim(),
      });

      if (response.success) {
        // Fingerprint login başarılı
        // WebAuthn destekleniyorsa, WebAuthn kaydını öner
        if (webAuthnSupported) {
          setCurrentStep('webauthn');
        } else {
          // WebAuthn desteklenmiyor, direkt tamamla
          setCurrentStep('complete');
        }
      } else {
        setApiError(response.message || 'Cihaz kaydı başarısız oldu.');
      }
    } catch (error: unknown) {
      const message = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Cihaz kaydı başarısız oldu. Lütfen tekrar deneyin.',
      });
      setApiError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2: WebAuthn kayıt (opsiyonel - authenticated olarak)
  const handleWebAuthnRegistration = async () => {
    setApiError(null);
    clearWebAuthnError();

    const result = await registerCredential(deviceName.trim());

    if (result?.success) {
      setWebAuthnRegistered(true);
      setCurrentStep('complete');
    } else {
      setApiError(result?.message || webAuthnError || 'Biyometrik kayıt başarısız.');
    }
  };

  // WebAuthn'ı atla
  const skipWebAuthn = () => {
    setCurrentStep('complete');
  };

  if (!state) {
    return null;
  }

  const isLoading = fingerprintLoading || isSubmitting || authLoading;

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-6">
        {/* Back Link */}
        <Link
          to="/login"
          className="flex items-center gap-1 text-white/60 hover:text-white transition-colors text-sm mb-4"
          aria-label="Giriş sayfasına geri dön"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Giriş Yap</span>
        </Link>

        {/* Title */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-mtu-turquoise-500/20 mb-4">
            {currentStep === 'complete' ? (
              <CheckCircle2 className="w-8 h-8 text-green-400" aria-hidden="true" />
            ) : currentStep === 'webauthn' ? (
              <Fingerprint className="w-8 h-8 text-mtu-turquoise-400" aria-hidden="true" />
            ) : (
              <Smartphone className="w-8 h-8 text-mtu-turquoise-400" aria-hidden="true" />
            )}
          </div>
          <h2 className="text-xl font-bold text-white">
            {currentStep === 'complete'
              ? 'Cihaz Kaydı Tamamlandı'
              : currentStep === 'webauthn'
                ? 'Biyometrik Kayıt'
                : 'Cihaz Kaydı'}
          </h2>
          <p className="text-white/60 text-sm mt-1">
            {currentStep === 'complete'
              ? 'Cihazınız başarıyla bağlandı'
              : currentStep === 'webauthn'
                ? 'Güvenliğinizi artırmak için biyometrik doğrulama ekleyin'
                : 'Bu cihazı hesabınıza bağlayın'}
          </p>
        </div>
      </div>

      {/* Step Indicators */}
      <div className="flex items-center justify-center gap-2 mb-6">
        <div className={`h-1.5 w-12 rounded-full transition-colors ${
          currentStep === 'fingerprint' ? 'bg-mtu-turquoise-400' : 'bg-mtu-turquoise-400/40'
        }`} />
        {webAuthnSupported && (
          <div className={`h-1.5 w-12 rounded-full transition-colors ${
            currentStep === 'webauthn' ? 'bg-mtu-turquoise-400' : currentStep === 'complete' ? 'bg-mtu-turquoise-400/40' : 'bg-white/10'
          }`} />
        )}
        <div className={`h-1.5 w-12 rounded-full transition-colors ${
          currentStep === 'complete' ? 'bg-green-400' : 'bg-white/10'
        }`} />
      </div>

      {/* ═══════════════ STEP 1: FINGERPRINT ═══════════════ */}
      {currentStep === 'fingerprint' && (
        <>
          {/* Device Info Card */}
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3 }}
            className="p-4 rounded-xl bg-white/5 border border-white/10 mb-4"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
                <Fingerprint className="w-5 h-5 text-mtu-turquoise-400" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-medium text-sm">Cihaz Parmak İzi</h3>
                {fingerprintLoading ? (
                  <div className="flex items-center gap-2 mt-1">
                    <Loader2 className={`w-4 h-4 text-white/40 ${reducedMotion ? '' : 'animate-spin'}`} aria-hidden="true" />
                    <span className="text-white/40 text-xs">Alınıyor...</span>
                  </div>
                ) : fingerprint ? (
                  <p className="text-white/40 text-xs mt-1 font-mono truncate">
                    {fingerprint.slice(0, 20)}...
                  </p>
                ) : (
                  <p className="text-red-400 text-xs mt-1">
                    Parmak izi alınamadı
                  </p>
                )}
              </div>
            </div>
          </motion.div>

          {/* API Error */}
          {apiError && (
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
              className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 mb-4"
              role="alert"
              aria-live="polite"
            >
              <p className="text-red-400 text-sm text-center flex items-center justify-center gap-2">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                {apiError}
              </p>
            </motion.div>
          )}

          {/* Fingerprint Error */}
          {errors.fingerprint && (
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
              className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 mb-4"
              role="alert"
              aria-live="polite"
            >
              <p className="text-red-400 text-sm text-center flex items-center justify-center gap-2">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                {errors.fingerprint}
              </p>
            </motion.div>
          )}

          {/* Form */}
          <div className="space-y-4">
            {/* Device Name Input */}
            <Input
              variant="glass"
              label="Cihaz Adı"
              leftIcon={Smartphone}
              placeholder="Örn: Chrome - Windows"
              value={deviceName}
              onChange={(e) => {
                setDeviceName(e.target.value);
                if (errors.deviceName) setErrors((prev) => ({ ...prev, deviceName: '' }));
              }}
              error={errors.deviceName}
              hint="Bu cihazı tanımlamak için bir isim verin"
              aria-label="Cihaz adı"
            />

            {/* Confirm Binding Checkbox */}
            <Checkbox
              variant="glass"
              checked={confirmBinding}
              onChange={(e) => {
                setConfirmBinding(e.target.checked);
                if (errors.confirmBinding) setErrors((prev) => ({ ...prev, confirmBinding: '' }));
              }}
              label={
                <span className="text-white/80">
                  Bu cihazı hesabıma bağlamak istediğimi onaylıyorum.
                  <br />
                  <span className="text-white/50 text-xs">
                    Not: Hesabınıza sadece bir cihaz bağlayabilirsiniz.
                  </span>
                </span>
              }
              error={errors.confirmBinding}
            />

            {/* Warning */}
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.2, delay: reducedMotion ? 0 : 0.1 }}
              className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20"
            >
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" aria-hidden="true" />
                <p className="text-amber-400/80 text-xs">
                  <strong>Önemli:</strong> Cihaz bağlandıktan sonra sadece bu cihazdan yoklama verebilirsiniz.
                  Cihaz değişikliği için yönetici onayı gerekir.
                </p>
              </div>
            </motion.div>

            {/* Submit Button */}
            <Button
              type="button"
              variant="secondary"
              fullWidth
              size="lg"
              onClick={handleFingerprintBinding}
              isLoading={isLoading}
              loadingText="Cihaz bağlanıyor..."
              disabled={fingerprintLoading || !fingerprint}
            >
              Cihazı Bağla
            </Button>
          </div>
        </>
      )}

      {/* ═══════════════ STEP 2: WEBAUTHN REGISTRATION ═══════════════ */}
      {currentStep === 'webauthn' && (
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.3 }}
          className="space-y-4"
        >
          {/* WebAuthn Info Card */}
          <div className="p-4 rounded-xl bg-mtu-turquoise-500/10 border border-mtu-turquoise-500/20">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
                <Fingerprint className="w-5 h-5 text-mtu-turquoise-400" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <h3 className="text-white font-medium text-sm">Biyometrik Doğrulama</h3>
                <p className="text-white/60 text-xs mt-1">
                  Cihazınızın parmak izi okuyucusu, yüz tanıma veya güvenlik anahtarı ile
                  hesabınızı daha güvenli hale getirin. Sonraki girişlerde şifre yerine
                  biyometrik doğrulama kullanabilirsiniz.
                </p>
              </div>
            </div>
          </div>

          {/* Error */}
          {(apiError || webAuthnError) && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20" role="alert">
              <p className="text-red-400 text-sm text-center flex items-center justify-center gap-2">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                {apiError || webAuthnError}
              </p>
            </div>
          )}

          {/* Buttons */}
          <Button
            type="button"
            variant="secondary"
            fullWidth
            size="lg"
            onClick={handleWebAuthnRegistration}
            isLoading={webAuthnLoading}
            loadingText="Biyometrik doğrulama bekleniyor..."
            leftIcon={Fingerprint}
          >
            Biyometrik Kayıt Yap
          </Button>

          <Button
            type="button"
            variant="ghost"
            fullWidth
            size="md"
            onClick={skipWebAuthn}
            disabled={webAuthnLoading}
          >
            Şimdilik Atla
          </Button>

          <p className="text-center text-white/40 text-xs">
            Biyometrik kaydı daha sonra ayarlardan da yapabilirsiniz.
          </p>
        </motion.div>
      )}

      {/* ═══════════════ STEP 3: COMPLETE ═══════════════ */}
      {currentStep === 'complete' && (
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          transition={{ duration: reducedMotion ? 0 : 0.3 }}
          className="space-y-4 text-center"
        >
          {/* Success Icon */}
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-500/10 border border-green-500/20">
            <CheckCircle2 className="w-10 h-10 text-green-400" aria-hidden="true" />
          </div>

          <div>
            <h3 className="text-white font-semibold text-lg">Cihaz Başarıyla Kaydedildi!</h3>
            <p className="text-white/60 text-sm mt-1">
              {webAuthnRegistered
                ? 'Cihaz parmak izi ve biyometrik doğrulama başarıyla kaydedildi.'
                : 'Cihaz parmak izi başarıyla kaydedildi.'}
            </p>
          </div>

          {/* Status badges */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 p-3 rounded-xl bg-green-500/10 border border-green-500/20">
              <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" aria-hidden="true" />
              <span className="text-green-400/80 text-sm">Cihaz Parmak İzi Kaydı</span>
            </div>
            <div className={`flex items-center gap-2 p-3 rounded-xl ${
              webAuthnRegistered
                ? 'bg-green-500/10 border border-green-500/20'
                : 'bg-white/5 border border-white/10'
            }`}>
              {webAuthnRegistered ? (
                <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" aria-hidden="true" />
              ) : (
                <Fingerprint className="w-4 h-4 text-white/30 shrink-0" aria-hidden="true" />
              )}
              <span className={`text-sm ${webAuthnRegistered ? 'text-green-400/80' : 'text-white/40'}`}>
                {webAuthnRegistered ? 'Biyometrik Doğrulama Kaydı' : 'Biyometrik Doğrulama (Kayıtlı Değil)'}
              </span>
            </div>
          </div>

          <p className="text-white/40 text-xs">
            Dashboard'a yönlendiriliyorsunuz...
          </p>
        </motion.div>
      )}

      {/* Help Link */}
      {currentStep === 'fingerprint' && (
        <p className="text-center text-white/50 text-xs mt-6">
          Sorun mu yaşıyorsunuz?{' '}
          <Link
            to="/help/device-binding"
            className="text-mtu-turquoise-400 hover:text-mtu-turquoise-300 hover:underline"
          >
            Yardım alın
          </Link>
        </p>
      )}
    </div>
  );
}
