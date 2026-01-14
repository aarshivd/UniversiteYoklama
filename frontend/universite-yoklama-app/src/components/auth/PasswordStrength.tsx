'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { cn } from '@/utils/cn';

// ============================================================================
// TYPES
// ============================================================================
export interface PasswordRule {
  id: string;
  label: string;
  test: (password: string) => boolean;
}

export interface PasswordStrengthProps {
  password: string;
  className?: string;
  showRules?: boolean;
  compact?: boolean;
  rules?: PasswordRule[];
}

// ============================================================================
// DEFAULT RULES
// ============================================================================
const defaultRules: PasswordRule[] = [
  { id: 'length', label: 'En az 6 karakter', test: (p) => p.length >= 6 },
  { id: 'uppercase', label: 'Bir büyük harf (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { id: 'lowercase', label: 'Bir küçük harf (a-z)', test: (p) => /[a-z]/.test(p) },
  { id: 'number', label: 'Bir rakam (0-9)', test: (p) => /\d/.test(p) },
];

// ============================================================================
// STRENGTH LABELS
// ============================================================================
interface StrengthLabel {
  text: string;
  color: string;
  bg: string;
}

function getStrengthLabel(passedCount: number, totalRules: number): StrengthLabel {
  const percentage = passedCount / totalRules;

  if (percentage <= 0.25) {
    return { text: 'Zayıf', color: 'text-red-400', bg: 'bg-red-500' };
  }
  if (percentage <= 0.5) {
    return { text: 'Orta', color: 'text-amber-400', bg: 'bg-amber-500' };
  }
  if (percentage <= 0.75) {
    return { text: 'İyi', color: 'text-yellow-400', bg: 'bg-yellow-500' };
  }
  return { text: 'Güçlü', color: 'text-emerald-400', bg: 'bg-emerald-500' };
}

// ============================================================================
// COMPONENT
// ============================================================================
export function PasswordStrength({
  password,
  className,
  showRules = true,
  compact = false,
  rules = defaultRules,
}: PasswordStrengthProps) {
  // Calculate strength
  const { strength, passedCount, strengthLabel } = useMemo(() => {
    const passed = rules.filter((rule) => rule.test(password)).length;
    const strengthValue = passed / rules.length;
    const label = password ? getStrengthLabel(passed, rules.length) : null;

    return {
      strength: strengthValue,
      passedCount: passed,
      strengthLabel: label,
    };
  }, [password, rules]);

  // Don't render if no password
  if (!password) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('space-y-3', className)}
    >
      {/* Strength Bar */}
      <div className={cn('space-y-1', compact && 'space-y-0.5')}>
        <div className="flex justify-between text-xs">
          <span className="text-white/60">Şifre Gücü</span>
          {strengthLabel && (
            <span className={cn('font-medium', strengthLabel.color)}>
              {strengthLabel.text}
            </span>
          )}
        </div>
        <div className={cn('h-2 bg-white/10 rounded-full overflow-hidden', compact && 'h-1.5')}>
          <motion.div
            className={cn('h-full rounded-full', strengthLabel?.bg)}
            initial={{ width: 0 }}
            animate={{ width: `${strength * 100}%` }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Rules List */}
      {showRules && (
        <ul className={cn('space-y-1', compact && 'space-y-0.5')}>
          {rules.map((rule, index) => {
            const passed = rule.test(password);
            return (
              <motion.li
                key={rule.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={cn(
                  'flex items-center gap-2 text-xs',
                  passed ? 'text-emerald-400' : 'text-white/40'
                )}
              >
                {passed ? (
                  <Check className={cn('w-3.5 h-3.5', compact && 'w-3 h-3')} aria-hidden="true" />
                ) : (
                  <X className={cn('w-3.5 h-3.5', compact && 'w-3 h-3')} aria-hidden="true" />
                )}
                {rule.label}
              </motion.li>
            );
          })}
        </ul>
      )}
    </motion.div>
  );
}

// ============================================================================
// HOOK - usePasswordStrength
// ============================================================================
export function usePasswordStrength(password: string, rules: PasswordRule[] = defaultRules) {
  return useMemo(() => {
    const passedRules = rules.filter((rule) => rule.test(password));
    const passedCount = passedRules.length;
    const strength = passedCount / rules.length;
    const isValid = passedCount === rules.length;
    const label = password ? getStrengthLabel(passedCount, rules.length) : null;

    return {
      strength,
      passedCount,
      totalRules: rules.length,
      isValid,
      passedRules,
      failedRules: rules.filter((rule) => !rule.test(password)),
      label,
    };
  }, [password, rules]);
}

// ============================================================================
// EXPORTS
// ============================================================================
export { defaultRules as passwordRules };
export default PasswordStrength;
