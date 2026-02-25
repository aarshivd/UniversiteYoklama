'use client';

import { motion } from 'framer-motion';
import { GraduationCap, BookOpen, ArrowRight } from 'lucide-react';

// Components
import { Button } from '@/components/atoms/Button';

// Hooks
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Utils
import { cn } from '@/utils/cn';

// Types
import type { StepProps, UserType } from './index';

// ============================================================================
// TYPES
// ============================================================================
interface AccountTypeOption {
  value: UserType;
  icon: typeof GraduationCap;
  title: string;
  description: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================
const accountTypes: AccountTypeOption[] = [
  {
    value: 'Student',
    icon: GraduationCap,
    title: 'Öğrenci',
    description: 'Öğrenci olarak kayıt ol ve derslerine yoklama ver',
  },
  {
    value: 'Teacher',
    icon: BookOpen,
    title: 'Öğretim Görevlisi',
    description: 'Öğretim görevlisi olarak kayıt ol ve derslerini yönet',
  },
];

// ============================================================================
// COMPONENT
// ============================================================================
export default function AccountTypeStep({ data, onChange, onNext, errors }: StepProps) {
  const reducedMotion = usePrefersReducedMotion();

  const handleSelect = (type: UserType) => {
    onChange('userType', type);
  };

  return (
    <div className="space-y-5">
      {/* Account Type Options */}
      <div className="space-y-3">
        {accountTypes.map((option) => {
          const Icon = option.icon;
          const isSelected = data.userType === option.value;

          return (
            <motion.button
              key={option.value}
              type="button"
              onClick={() => handleSelect(option.value)}
              className={cn(
                'w-full p-5 rounded-2xl border-2 transition-all text-left',
                'backdrop-blur-lg bg-white/60',
                'focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50',
                isSelected
                  ? 'border-mtu-turquoise-500 bg-mtu-turquoise-50 shadow-lg shadow-mtu-turquoise-500/20'
                  : 'border-mtu-navy-200/30 hover:border-mtu-navy-200/50 hover:bg-white/80'
              )}
              whileHover={reducedMotion ? undefined : { scale: 1.01 }}
              whileTap={reducedMotion ? undefined : { scale: 0.99 }}
              aria-pressed={isSelected}
              aria-label={`${option.title}: ${option.description}`}
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div
                  className={cn(
                    'w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
                    'transition-colors duration-300',
                    isSelected
                      ? 'bg-mtu-turquoise-100 text-mtu-turquoise-600'
                      : 'bg-mtu-navy-100 text-mtu-navy-400'
                  )}
                >
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <h3
                    className={cn(
                      'text-base font-semibold transition-colors',
                      isSelected ? 'text-mtu-navy-800' : 'text-mtu-navy-600'
                    )}
                  >
                    {option.title}
                  </h3>
                  <p className="text-sm text-mtu-gray-500 mt-0.5">
                    {option.description}
                  </p>
                </div>

                {/* Selection Indicator */}
                <div
                  className={cn(
                    'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0',
                    'transition-all duration-300',
                    isSelected
                      ? 'border-mtu-turquoise-500 bg-mtu-turquoise-500'
                      : 'border-mtu-navy-200/50'
                  )}
                  aria-hidden="true"
                >
                  {isSelected && (
                    <motion.div
                      initial={reducedMotion ? { opacity: 0 } : { scale: 0 }}
                      animate={reducedMotion ? { opacity: 1 } : { scale: 1 }}
                      transition={{ duration: reducedMotion ? 0 : 0.2 }}
                      className="w-2 h-2 bg-white rounded-full"
                    />
                  )}
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Error Message */}
      {errors.userType && (
        <motion.p
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
          className="text-red-600 text-sm text-center"
          role="alert"
          aria-live="polite"
        >
          {errors.userType}
        </motion.p>
      )}

      {/* Continue Button */}
      <Button
        type="button"
        variant="secondary"
        fullWidth
        size="lg"
        rightIcon={ArrowRight}
        onClick={onNext}
        disabled={!data.userType}
      >
        Devam Et
      </Button>
    </div>
  );
}
