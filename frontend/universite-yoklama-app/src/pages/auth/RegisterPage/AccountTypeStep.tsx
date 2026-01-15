'use client';

import { motion } from 'framer-motion';
import { GraduationCap, BookOpen, ArrowRight } from 'lucide-react';

// Components
import { Button } from '@/components/atoms/Button';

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
                'backdrop-blur-lg bg-white/5',
                'focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50',
                isSelected
                  ? 'border-mtu-turquoise-500 bg-mtu-turquoise-500/10 shadow-lg shadow-mtu-turquoise-500/20'
                  : 'border-white/10 hover:border-white/20 hover:bg-white/10'
              )}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div
                  className={cn(
                    'w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0',
                    'transition-colors duration-300',
                    isSelected
                      ? 'bg-mtu-turquoise-500/20 text-mtu-turquoise-400'
                      : 'bg-white/10 text-white/60'
                  )}
                >
                  <Icon className="w-6 h-6" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <h3
                    className={cn(
                      'text-base font-semibold transition-colors',
                      isSelected ? 'text-white' : 'text-white/80'
                    )}
                  >
                    {option.title}
                  </h3>
                  <p className="text-sm text-white/50 mt-0.5">
                    {option.description}
                  </p>
                </div>

                {/* Selection Indicator */}
                <div
                  className={cn(
                    'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0',
                    'transition-all duration-300',
                    isSelected
                      ? 'border-mtu-turquoise-500 bg-mtu-turquoise-500'
                      : 'border-white/30'
                  )}
                >
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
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
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-red-400 text-sm text-center"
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
