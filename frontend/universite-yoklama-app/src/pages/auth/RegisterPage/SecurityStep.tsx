'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { motion } from 'framer-motion';
import { Lock, ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';

import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { PasswordStrength } from '@/components/atoms/PasswordStrength';

import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

import type { StepProps } from './index';

interface SecurityStepProps extends StepProps {
  isLoading?: boolean;
  apiError?: string | null;
}

export default function SecurityStep({
  data,
  onChange,
  onNext,
  errors,
  isLoading = false,
  apiError = null,
}: SecurityStepProps) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div className="space-y-4">
      {}
      {apiError && (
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
            {apiError}
          </p>
        </motion.div>
      )}

      {}
      <Input
        variant="glass-light"
        type="password"
        label={t('auth.password')}
        leftIcon={Lock}
        placeholder={t('auth.passwordPlaceholder')}
        value={data.password}
        onChange={(e) => onChange('password', e.target.value)}
        error={errors.password}
        aria-label={t('auth.password')}
        aria-describedby="password-requirements"
      />
      <div id="password-requirements" className="sr-only">
        {t('auth.passwordRequirements')}
      </div>

      {}
      {data.password && (
        <PasswordStrength
          password={data.password}
          variant="default"
          size="sm"
          showRequirements
          showStrengthBar
          showScore
        />
      )}

      {}
      <Input
        variant="glass-light"
        type="password"
        label={t('auth.confirmPassword')}
        leftIcon={ShieldCheck}
        placeholder={t('auth.passwordPlaceholder')}
        value={data.confirmPassword}
        onChange={(e) => onChange('confirmPassword', e.target.value)}
        error={errors.confirmPassword}
        aria-label={t('auth.confirmPassword')}
      />

      {}
      <Button
        type="button"
        variant="secondary"
        fullWidth
        size="lg"
        rightIcon={ArrowRight}
        onClick={onNext}
        isLoading={isLoading}
        loadingText={t('auth.sending')}
      >
        {t('auth.register')}
      </Button>
    </div>
  );
}

