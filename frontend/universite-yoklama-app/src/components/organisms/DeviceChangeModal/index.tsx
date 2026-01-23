'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Smartphone, Send, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { useDeviceFingerprint } from '@/hooks/useDeviceFingerprint';
import { authApi } from '@/services/api/authApi';
import { handleApiError } from '@/utils/errorHandler';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// ════════════════════════════════════════════════════════════════════════════
// VALIDATION SCHEMA
// ════════════════════════════════════════════════════════════════════════════

const deviceChangeSchema = z.object({
  newDeviceName: z
    .string()
    .max(200, 'Cihaz adı en fazla 200 karakter olabilir')
    .optional(),
  reason: z
    .string()
    .min(10, 'Sebep en az 10 karakter olmalıdır')
    .max(500, 'Sebep en fazla 500 karakter olabilir'),
});

type DeviceChangeFormData = z.infer<typeof deviceChangeSchema>;

// ════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ════════════════════════════════════════════════════════════════════════════

interface DeviceChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DeviceChangeModal({ isOpen, onClose }: DeviceChangeModalProps) {
  const reducedMotion = usePrefersReducedMotion();
  const queryClient = useQueryClient();
  const { fingerprint, isLoading: fingerprintLoading } = useDeviceFingerprint();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DeviceChangeFormData>({
    resolver: zodResolver(deviceChangeSchema),
    defaultValues: {
      newDeviceName: '',
      reason: '',
    },
  });

  const handleClose = () => {
    reset();
    setIsSuccess(false);
    setApiError(null);
    onClose();
  };

  const onSubmit = async (data: DeviceChangeFormData) => {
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
        // Refresh pending request query
        queryClient.invalidateQueries({ queryKey: ['pending-device-request'] });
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

  // Success state
  if (isSuccess) {
    return (
      <Modal isOpen={isOpen} onClose={handleClose} size="sm">
        <div className="text-center py-6">
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { scale: 0 }}
            animate={reducedMotion ? { opacity: 1 } : { scale: 1 }}
            transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 200, damping: 15 }}
            className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4"
          >
            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
          </motion.div>
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
            Talep Gönderildi!
          </h3>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mb-6">
            Cihaz değişiklik talebiniz başarıyla gönderildi.
            Yöneticiniz onayladığında e-posta ile bilgilendirileceksiniz.
          </p>
          <Button variant="primary" onClick={handleClose} className="w-full">
            Tamam
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Cihaz Değişiklik Talebi"
      description="Yeni cihazınızı kullanabilmek için talep oluşturun"
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* API Error */}
        <AnimatePresence>
          {apiError && (
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              className="p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20"
            >
              <p className="text-red-600 dark:text-red-400 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {apiError}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Device Name */}
        <div>
          <label className="block text-sm font-medium text-mtu-navy-900 dark:text-white mb-2">
            Cihaz Adı (Opsiyonel)
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Smartphone className="h-5 w-5 text-mtu-gray-400" />
            </div>
            <input
              type="text"
              {...register('newDeviceName')}
              disabled={isSubmitting}
              placeholder="Örn: Chrome - Windows 11"
              className={`
                w-full pl-10 pr-4 py-3 rounded-xl
                bg-mtu-gray-50 dark:bg-mtu-navy-800
                border text-mtu-navy-900 dark:text-white
                placeholder:text-mtu-gray-400
                focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500 focus:border-transparent
                disabled:opacity-50 disabled:cursor-not-allowed
                transition-all duration-200
                ${errors.newDeviceName ? 'border-red-400' : 'border-mtu-gray-200 dark:border-mtu-navy-700'}
              `}
            />
          </div>
          {errors.newDeviceName && (
            <p className="mt-1.5 text-red-500 text-xs flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {errors.newDeviceName.message}
            </p>
          )}
        </div>

        {/* Reason */}
        <div>
          <label className="block text-sm font-medium text-mtu-navy-900 dark:text-white mb-2">
            Değişiklik Sebebi <span className="text-red-500">*</span>
          </label>
          <textarea
            {...register('reason')}
            rows={4}
            placeholder="Neden cihaz değiştirmeniz gerekiyor? (En az 10 karakter)"
            disabled={isSubmitting}
            className={`
              w-full px-4 py-3 rounded-xl resize-none
              bg-mtu-gray-50 dark:bg-mtu-navy-800
              border text-mtu-navy-900 dark:text-white
              placeholder:text-mtu-gray-400
              focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500 focus:border-transparent
              disabled:opacity-50 disabled:cursor-not-allowed
              transition-all duration-200
              ${errors.reason ? 'border-red-400' : 'border-mtu-gray-200 dark:border-mtu-navy-700'}
            `}
          />
          {errors.reason && (
            <p className="mt-1.5 text-red-500 text-xs flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {errors.reason.message}
            </p>
          )}
        </div>

        {/* Fingerprint Status */}
        <div className="p-4 rounded-xl bg-mtu-gray-50 dark:bg-mtu-navy-800 border border-mtu-gray-200 dark:border-mtu-navy-700">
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
            <span className="text-mtu-gray-600 dark:text-mtu-gray-400 text-sm">
              {fingerprintLoading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className={`w-4 h-4 ${reducedMotion ? '' : 'animate-spin'}`} />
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
            <p className="mt-2 text-mtu-gray-400 dark:text-mtu-gray-500 text-xs font-mono truncate">
              ID: {fingerprint.slice(0, 16)}...
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <Button type="button" variant="ghost" onClick={handleClose} disabled={isSubmitting}>
            İptal
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            disabled={!fingerprint || fingerprintLoading}
            rightIcon={Send}
          >
            Talep Gönder
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default DeviceChangeModal;
