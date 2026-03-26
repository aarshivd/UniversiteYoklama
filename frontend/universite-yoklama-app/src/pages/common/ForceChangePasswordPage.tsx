'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/atoms/Button';
import { PasswordStrength } from '@/components/atoms/PasswordStrength';
import { authApi } from '@/services/api/authApi';
import { useAuth } from '@/contexts/AuthContext';
import { getDashboardPath } from '@/utils/formatters';
import { handleApiError } from '@/utils/errorHandler';

// Create schema inside component to use translations
function createChangePasswordSchema(t: any) {
  return z
    .object({
      currentPassword: z.string().min(1, t('forceChangePasswordPage.currentPasswordRequired')),
      newPassword: z
        .string()
        .min(6, t('forceChangePasswordPage.newPasswordMinLength'))
        .max(100, t('auth.passwordMinLength'))
        .regex(
          /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
          t('forceChangePasswordPage.newPasswordComplexity')
        ),
      confirmPassword: z.string().min(1, t('forceChangePasswordPage.confirmPasswordRequired')),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: t('forceChangePasswordPage.passwordsMismatch'),
      path: ['confirmPassword'],
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: t('forceChangePasswordPage.sameAsCurrentPassword'),
      path: ['newPassword'],
    });
}

type ChangePasswordFormData = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export default function ForceChangePasswordPage() {
  const { t } = useTranslation();
  const changePasswordSchema = createChangePasswordSchema(t);
  const { user } = useAuth();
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
        setTimeout(() => {

          const dashboardPath = getDashboardPath(user?.userType ?? 'Student');
          window.location.href = dashboardPath;
        }, 1500);
      } else {
        setApiError(response.message || t('auth.passwordChangeFailed'));
      }
    } catch (error: unknown) {
      const errorMessage = handleApiError(error, {
        showToast: false,
        defaultMessage: t('auth.passwordChangeFailedRetry'),
      });
      setApiError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-primary-50/30 dark:from-mtu-navy-950 dark:via-mtu-navy-900 dark:to-mtu-navy-950 p-4">
        <div className="max-w-md w-full text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4"
          >
            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
          </motion.div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            {t('forceChangePasswordPage.successTitle')}
          </h2>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('forceChangePasswordPage.redirecting')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-primary-50/30 dark:from-mtu-navy-950 dark:via-mtu-navy-900 dark:to-mtu-navy-950 p-4">
      <div className="max-w-md w-full">
        <div className="bg-white dark:bg-mtu-navy-800 rounded-2xl shadow-xl border border-mtu-gray-200 dark:border-mtu-navy-700 p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-full bg-amber-500/20 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-7 h-7 text-amber-500" />
            </div>
            <h1 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
              {t('forceChangePasswordPage.forceChangeTitle')}
            </h1>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              {t('forceChangePasswordPage.forceChangeDesc')}
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* API Error */}
            <AnimatePresence>
              {apiError && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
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
                {t('auth.currentPassword')} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-mtu-gray-400" />
                </div>
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  {...register('currentPassword')}
                  disabled={isSubmitting}
                  placeholder={t('forceChangePasswordPage.currentPasswordRequired')}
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
                {t('auth.newPassword')} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-mtu-gray-400" />
                </div>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  {...register('newPassword')}
                  disabled={isSubmitting}
                  placeholder={t('auth.passwordPlaceholder')}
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
              {newPassword && (
                <div className="mt-2">
                  <PasswordStrength password={newPassword} />
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-mtu-navy-900 dark:text-white mb-2">
                {t('auth.confirmPassword')} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-mtu-gray-400" />
                </div>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  {...register('confirmPassword')}
                  disabled={isSubmitting}
                  placeholder={t('auth.passwordPlaceholder')}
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

            {/* Submit */}
            <Button type="submit" variant="primary" isLoading={isSubmitting} className="w-full">
              {t('auth.changePasswordBtn')}
            </Button>
          </form>

          <p className="mt-6 text-xs text-center text-mtu-gray-400 dark:text-mtu-gray-500">
            {t('forceChangePasswordPage.systemName')}
          </p>
        </div>
      </div>
    </div>
  );
}
