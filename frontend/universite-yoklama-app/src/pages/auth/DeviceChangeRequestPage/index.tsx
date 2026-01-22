'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Smartphone, Send, ArrowLeft, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { useDeviceFingerprint } from '@/hooks/useDeviceFingerprint';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { deviceChangeRequestSchema, type DeviceChangeRequestFormData } from '@/utils/validators';
import { handleApiError } from '@/utils/errorHandler';
import { authApi } from '@/services/api/authApi';

// ════════════════════════════════════════════════════════════════════════════
// DEVICE CHANGE REQUEST PAGE
// ════════════════════════════════════════════════════════════════════════════

export default function DeviceChangeRequestPage() {
  const navigate = useNavigate();
  const { fingerprint, isLoading: fingerprintLoading } = useDeviceFingerprint();

  // Accessibility: Reduced motion preference
  const reducedMotion = usePrefersReducedMotion();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(deviceChangeRequestSchema),
    defaultValues: {
      newDeviceFingerprint: '',
      newDeviceName: '',
      reason: '',
    } satisfies DeviceChangeRequestFormData,
  });

  const onSubmit = async (data: DeviceChangeRequestFormData) => {
    if (!fingerprint) {
      setApiError('Cihaz parmak izi alınamadı. Sayfayı yenileyip tekrar deneyin.');
      return;
    }

    setIsSubmitting(true);
    setApiError(null);

    try {
      const response = await authApi.requestDeviceChange({
        newDeviceFingerprint: fingerprint,
        newDeviceName: data.newDeviceName || `${navigator.userAgent.slice(0, 50)}...`,
        reason: data.reason,
      });

      if (response.success) {
        setIsSuccess(true);
      } else {
        setApiError(response.message || 'Talep gönderilemedi. Lütfen tekrar deneyin.');
      }
    } catch (error: unknown) {
      const errorMessage = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Bir hata oluştu. Lütfen tekrar deneyin.',
      });
      setApiError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success State
  if (isSuccess) {
    return (
      <motion.div
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
        animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
        transition={{ duration: reducedMotion ? 0 : 0.3 }}
        className="w-full max-w-md mx-auto"
      >
        <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 text-center shadow-2xl">
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { scale: 0 }}
            animate={reducedMotion ? { opacity: 1 } : { scale: 1 }}
            transition={reducedMotion ? { duration: 0 } : { type: 'spring', delay: 0.2, stiffness: 200, damping: 15 }}
            className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-6"
          >
            <CheckCircle2 className="w-10 h-10 text-emerald-500" aria-hidden="true" />
          </motion.div>

          <motion.h2
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3, delay: reducedMotion ? 0 : 0.3 }}
            className="text-2xl font-bold text-white mb-3"
            role="status"
          >
            Talep Gönderildi!
          </motion.h2>

          <motion.p
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3, delay: reducedMotion ? 0 : 0.4 }}
            className="text-white/60 mb-6 leading-relaxed"
          >
            Cihaz değişiklik talebiniz başarıyla gönderildi.
            Yöneticiniz onayladığında e-posta ile bilgilendirileceksiniz.
          </motion.p>

          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3, delay: reducedMotion ? 0 : 0.5 }}
          >
            <Button
              variant="glass"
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

  // Form State
  return (
    <motion.div
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.3 }}
      className="w-full max-w-md mx-auto"
    >
      <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { scale: 0, rotate: -180 }}
            animate={reducedMotion ? { opacity: 1 } : { scale: 1, rotate: 0 }}
            transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 200, damping: 15 }}
            className="w-16 h-16 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center mx-auto mb-4"
          >
            <Smartphone className="w-8 h-8 text-mtu-turquoise-400" aria-hidden="true" />
          </motion.div>

          <h1 className="text-2xl font-bold text-white mb-2">Cihaz Değişiklik Talebi</h1>
          <p className="text-white/60 text-sm leading-relaxed">
            Yeni cihazınızı kullanabilmek için yöneticinizden onay almanız gerekmektedir.
          </p>
        </div>

        {/* Error Message */}
        {apiError && (
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
            className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20"
            role="alert"
            aria-live="polite"
          >
            <p className="text-red-400 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              {apiError}
            </p>
          </motion.div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Device Name */}
          <Input
            variant="glass"
            label="Cihaz Adı"
            leftIcon={Smartphone}
            placeholder="Örn: Chrome - Windows 11"
            {...register('newDeviceName')}
            error={errors.newDeviceName?.message}
            disabled={isSubmitting}
            aria-label="Cihaz adı"
          />

          {/* Reason */}
          <div>
            <label className="block text-white/80 text-sm font-medium mb-2">
              Değişiklik Sebebi <span className="text-red-400">*</span>
            </label>
            <textarea
              {...register('reason')}
              rows={4}
              placeholder="Neden cihaz değiştirmeniz gerekiyor? (En az 10 karakter)"
              disabled={isSubmitting}
              aria-label="Değişiklik sebebi"
              className={`
                w-full px-4 py-3 rounded-xl resize-none
                bg-white/5 border text-white placeholder:text-white/30
                focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500 focus:border-transparent
                disabled:opacity-50 disabled:cursor-not-allowed
                transition-all duration-200
                ${errors.reason ? 'border-red-400' : 'border-white/20'}
              `}
            />
            {errors.reason && (
              <motion.p
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -5 }}
                animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.2 }}
                className="mt-1.5 text-red-400 text-xs flex items-center gap-1"
                role="alert"
              >
                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                {errors.reason.message}
              </motion.p>
            )}
          </div>

          {/* Fingerprint Status */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-3">
              {(() => {
                const pulseClass = !fingerprint && !reducedMotion ? 'animate-pulse' : '';
                const bgClass = fingerprint ? 'bg-emerald-500' : `bg-amber-500 ${pulseClass}`;
                return (
                  <div
                    className={`w-3 h-3 rounded-full transition-all duration-300 ${bgClass}`}
                  />
                );
              })()}
              <span className="text-white/60 text-sm">
                {fingerprintLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className={`w-4 h-4 ${reducedMotion ? '' : 'animate-spin'}`} aria-hidden="true" />
                    Cihaz parmak izi alınıyor...
                  </span>
                ) : fingerprint ? (
                  'Cihaz parmak izi hazır'
                ) : (
                  'Parmak izi alınamadı - Sayfayı yenileyin'
                )}
              </span>
            </div>
            {fingerprint && (
              <p className="mt-2 text-white/40 text-xs font-mono truncate">
                ID: {fingerprint.slice(0, 16)}...
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate('/login')}
              disabled={isSubmitting}
              className="flex-1"
              leftIcon={ArrowLeft}
              aria-label="Giriş sayfasına geri dön"
            >
              Geri
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              disabled={!fingerprint || fingerprintLoading}
              className="flex-1"
              rightIcon={Send}
              aria-label="Cihaz değişiklik talebini gönder"
            >
              Talep Gönder
            </Button>
          </div>
        </form>

        {/* Info Note */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reducedMotion ? 0 : 0.3, delay: reducedMotion ? 0 : 0.5 }}
          className="mt-6 text-center text-white/40 text-xs"
        >
          Talebiniz yöneticinize iletilecek ve onay sonrası
          e-posta ile bilgilendirileceksiniz.
        </motion.p>
      </div>
    </motion.div>
  );
}
