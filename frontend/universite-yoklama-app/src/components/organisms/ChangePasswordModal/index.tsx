'use client';


import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { PasswordStrength } from '@/components/atoms/PasswordStrength';
import { authApi } from '@/services/api/authApi';
import { handleApiError } from '@/utils/errorHandler';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// ════════════════════════════════════════════════════════════════════════════
// VALIDATION SCHEMA
// ════════════════════════════════════════════════════════════════════════════

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Mevcut şifre gereklidir'),
    newPassword: z
      .string()
      .min(6, 'Yeni şifre en az 6 karakter olmalıdır')
      .max(100, 'Şifre en fazla 100 karakter olabilir')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        'Şifre en az bir büyük harf, bir küçük harf ve bir rakam içermelidir'
      ),
    confirmPassword: z.string().min(1, 'Şifre tekrarı gereklidir'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Şifreler eşleşmiyor',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'Yeni şifre mevcut şifre ile aynı olamaz',
    path: ['newPassword'],
  });

type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

// ════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ════════════════════════════════════════════════════════════════════════════

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ isOpen, onClose }: ChangePasswordModalProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPassword = watch('newPassword');

  const handleClose = () => {
  
    reset();
    setIsSuccess(false);
    setApiError(null);
    onClose();
  };

  const onSubmit = async (data: ChangePasswordFormData) => {
  
    setIsSubmitting(true);
    setApiError(null);

    try {
      const response = await authApi.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });

      if (response.success) {
        setIsSuccess(true);
      } else {
        setApiError(response.message || 'Şifre değiştirilemedi. Lütfen tekrar deneyin.');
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
            Şifre Değiştirildi!
          </h3>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mb-6">
            Şifreniz başarıyla güncellendi.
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
      title="Şifre Değiştir"
      description="Hesap şifrenizi güncelleyin"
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

        {/* Current Password */}
        <div>
          <label className="block text-sm font-medium text-mtu-navy-900 dark:text-white mb-2">
            Mevcut Şifre <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-mtu-gray-400" />
            </div>
            <input
              type={showCurrentPassword ? 'text' : 'password'}
              {...register('currentPassword')}
              disabled={isSubmitting}
              placeholder="Mevcut şifrenizi girin"
              className={`
                w-full pl-10 pr-10 py-3 rounded-xl
                bg-mtu-gray-50 dark:bg-mtu-navy-800
                border text-mtu-navy-900 dark:text-white
                placeholder:text-mtu-gray-400
                focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500 focus:border-transparent
                disabled:opacity-50 disabled:cursor-not-allowed
                transition-all duration-200
                ${errors.currentPassword ? 'border-red-400' : 'border-mtu-gray-200 dark:border-mtu-navy-700'}
              `}
            />
            <button
              type="button"
              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-mtu-gray-400 hover:text-mtu-gray-600"
            >
              {showCurrentPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          {errors.currentPassword && (
            <p className="mt-1.5 text-red-500 text-xs flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {errors.currentPassword.message}
            </p>
          )}
        </div>

        {/* New Password */}
        <div>
          <label className="block text-sm font-medium text-mtu-navy-900 dark:text-white mb-2">
            Yeni Şifre <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-mtu-gray-400" />
            </div>
            <input
              type={showNewPassword ? 'text' : 'password'}
              {...register('newPassword')}
              disabled={isSubmitting}
              placeholder="Yeni şifrenizi girin"
              className={`
                w-full pl-10 pr-10 py-3 rounded-xl
                bg-mtu-gray-50 dark:bg-mtu-navy-800
                border text-mtu-navy-900 dark:text-white
                placeholder:text-mtu-gray-400
                focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500 focus:border-transparent
                disabled:opacity-50 disabled:cursor-not-allowed
                transition-all duration-200
                ${errors.newPassword ? 'border-red-400' : 'border-mtu-gray-200 dark:border-mtu-navy-700'}
              `}
            />
            <button
              type="button"
              onClick={() => setShowNewPassword(!showNewPassword)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-mtu-gray-400 hover:text-mtu-gray-600"
            >
              {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          {errors.newPassword && (
            <p className="mt-1.5 text-red-500 text-xs flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {errors.newPassword.message}
            </p>
          )}
          {/* Password Strength Indicator */}
          {newPassword && (
            <div className="mt-2">
              <PasswordStrength password={newPassword} />
            </div>
          )}
        </div>

        {/* Confirm Password */}
        <div>
          <label className="block text-sm font-medium text-mtu-navy-900 dark:text-white mb-2">
            Yeni Şifre Tekrar <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-mtu-gray-400" />
            </div>
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              {...register('confirmPassword')}
              disabled={isSubmitting}
              placeholder="Yeni şifrenizi tekrar girin"
              className={`
                w-full pl-10 pr-10 py-3 rounded-xl
                bg-mtu-gray-50 dark:bg-mtu-navy-800
                border text-mtu-navy-900 dark:text-white
                placeholder:text-mtu-gray-400
                focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500 focus:border-transparent
                disabled:opacity-50 disabled:cursor-not-allowed
                transition-all duration-200
                ${errors.confirmPassword ? 'border-red-400' : 'border-mtu-gray-200 dark:border-mtu-navy-700'}
              `}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-mtu-gray-400 hover:text-mtu-gray-600"
            >
              {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1.5 text-red-500 text-xs flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <Button type="button" variant="ghost" onClick={handleClose} disabled={isSubmitting}>
            İptal
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Şifreyi Değiştir
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default ChangePasswordModal;
