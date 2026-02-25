'use client';

import { motion } from 'framer-motion';
import { Lock, ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

// Components
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Checkbox } from '@/components/atoms/Checkbox';
import { PasswordStrength } from '@/components/atoms/PasswordStrength';

// Hooks
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Types
import type { StepProps } from './index';

// ============================================================================
// TYPES
// ============================================================================
interface SecurityStepProps extends StepProps {
  isLoading?: boolean;
  apiError?: string | null;
}

// ============================================================================
// COMPONENT
// ============================================================================
export default function SecurityStep({
  data,
  onChange,
  onNext,
  errors,
  isLoading = false,
  apiError = null,
}: SecurityStepProps) {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div className="space-y-4">
      {/* API Error */}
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

      {/* Password Input */}
      <Input
        variant="glass-light"
        type="password"
        label="Şifre"
        leftIcon={Lock}
        placeholder="Şifrenizi belirleyin"
        value={data.password}
        onChange={(e) => onChange('password', e.target.value)}
        error={errors.password}
        aria-label="Şifre"
        aria-describedby="password-requirements"
      />
      <div id="password-requirements" className="sr-only">
        Şifre en az 6 karakter, 1 büyük harf, 1 küçük harf ve 1 rakam içermelidir
      </div>

      {/* Password Strength Indicator */}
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

      {/* Confirm Password Input */}
      <Input
        variant="glass-light"
        type="password"
        label="Şifre Tekrar"
        leftIcon={ShieldCheck}
        placeholder="Şifrenizi tekrar girin"
        value={data.confirmPassword}
        onChange={(e) => onChange('confirmPassword', e.target.value)}
        error={errors.confirmPassword}
        aria-label="Şifre tekrarı"
      />

      {/* Terms Checkbox */}
      <div className="pt-2">
        <Checkbox
          variant="glass-light"
          checked={data.acceptTerms}
          onChange={(e) => onChange('acceptTerms', e.target.checked)}
          label={
            <span className="text-mtu-navy-600">
              <Link
                to="/terms"
                className="text-mtu-turquoise-600 hover:text-mtu-turquoise-500 hover:underline"
                target="_blank"
              >
                Kullanım şartlarını
              </Link>{' '}
              ve{' '}
              <Link
                to="/privacy"
                className="text-mtu-turquoise-600 hover:text-mtu-turquoise-500 hover:underline"
                target="_blank"
              >
                gizlilik politikasını
              </Link>{' '}
              kabul ediyorum
            </span>
          }
          error={errors.acceptTerms}
        />
      </div>

      {/* Submit Button */}
      <Button
        type="button"
        variant="secondary"
        fullWidth
        size="lg"
        rightIcon={ArrowRight}
        onClick={onNext}
        isLoading={isLoading}
        loadingText="Kayıt yapılıyor..."
      >
        Kayıt Ol
      </Button>
    </div>
  );
}
