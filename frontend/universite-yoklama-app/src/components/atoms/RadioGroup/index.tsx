'use client';


import React, { forwardRef, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { AlertCircle, CheckCircle2, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface RadioOption {
  value: string | number;
  label: string;
  description?: string;
  disabled?: boolean;
  icon?: React.ReactNode | LucideIcon;
}

const radioVariants = cva(
  'transition-all duration-200',
  {
    variants: {
      variant: {
        default: '',
        cards: [
          'relative flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer',
          'hover:shadow-md',
        ].join(' '),
        'glass-cards': [
          'relative flex items-center gap-4 p-4 rounded-xl border cursor-pointer',
          'backdrop-blur-md hover:shadow-lg',
        ].join(' '),
        buttons: [
          'relative inline-flex items-center justify-center gap-2 rounded-xl cursor-pointer',
          'font-medium border-2 transition-all duration-200',
          'focus-within:ring-2 focus-within:ring-mtu-turquoise-500/20',
        ].join(' '),
        'glass-buttons': [
          'relative inline-flex items-center justify-center gap-2 rounded-xl cursor-pointer',
          'font-medium border backdrop-blur-md transition-all duration-200',
        ].join(' '),
      },
      size: {
        sm: 'text-xs',
        md: 'text-sm',
        lg: 'text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface RadioGroupProps extends VariantProps<typeof radioVariants> {
  options: RadioOption[];
  value?: string | number;
  onChange?: (value: string | number) => void;
  name?: string;
  label?: string;
  error?: string;
  hint?: string;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
  glow?: boolean;
  animated?: boolean;
}

export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(
  (
    {
      options,
      value,
      onChange,
      name,
      label,
      error,
      hint,
      orientation = 'vertical',
      variant = 'default',
      size = 'md',
      className,
      glow = false,
      animated = true,
    },
    ref
  ) => {
    const generatedId = useId();
    const groupName = name || generatedId;
    const hasError = !!error;

    const sizeClasses = {
      sm: { radio: 'w-4 h-4', dot: 'w-2 h-2', padding: 'px-3 py-2' },
      md: { radio: 'w-5 h-5', dot: 'w-2.5 h-2.5', padding: 'px-4 py-2.5' },
      lg: { radio: 'w-6 h-6', dot: 'w-3 h-3', padding: 'px-5 py-3' },
    };

    const renderIcon = (icon: React.ReactNode | LucideIcon) => {
      if (!icon) return null;

      // Eğer zaten geçerli bir React elementi ise (JSX), direkt döndür
      if (React.isValidElement(icon)) {
        return icon;
      }

      // Aksi halde, bir bileşen (function veya forwardRef) - render et
      return React.createElement(icon as React.ComponentType<{ className?: string }>, {
        className: 'w-5 h-5'
      });
    };

    const renderRadio = (_option: RadioOption, isSelected: boolean) => (
      <div
        className={cn(
          'rounded-full border-2 transition-all duration-200 flex items-center justify-center',
          sizeClasses[size || 'md'].radio,
          isSelected
            ? 'border-mtu-turquoise-500 bg-white dark:bg-mtu-navy-900'
            : 'border-mtu-gray-300 bg-white dark:border-mtu-navy-600 dark:bg-mtu-navy-800',
          'peer-hover:border-mtu-turquoise-400',
          'peer-focus-visible:ring-2 peer-focus-visible:ring-mtu-turquoise-500/20',
          'peer-disabled:opacity-50',
          hasError && 'border-red-500',
          glow && isSelected && 'shadow-lg shadow-mtu-turquoise-500/30'
        )}
      >
        <AnimatePresence mode="wait">
          {isSelected && (
            <motion.div
              initial={animated ? { scale: 0, opacity: 0 } : undefined}
              animate={{ scale: 1, opacity: 1 }}
              exit={animated ? { scale: 0, opacity: 0 } : undefined}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className={cn(
                'rounded-full bg-mtu-turquoise-500',
                sizeClasses[size || 'md'].dot
              )}
            />
          )}
        </AnimatePresence>
      </div>
    );

    const renderDefault = (option: RadioOption, optionId: string) => {
      const isSelected = value === option.value;

      return (
        <motion.label
          key={option.value}
          htmlFor={optionId}
          className={cn(
            'flex items-start gap-3 cursor-pointer group',
            option.disabled && 'opacity-50 cursor-not-allowed'
          )}
          whileHover={!option.disabled && animated ? { x: 2 } : undefined}
        >
          <input
            id={optionId}
            type="radio"
            name={groupName}
            value={option.value}
            checked={isSelected}
            onChange={() => !option.disabled && onChange?.(option.value)}
            disabled={option.disabled}
            aria-label={option.label}
            className="peer sr-only"
          />
          <div className="relative flex items-center justify-center mt-0.5">
            {renderRadio(option, isSelected)}
          </div>
          <div className="flex flex-col">
            <span
              className={cn(
                'font-medium text-mtu-navy-900 dark:text-white',
                radioVariants({ size })
              )}
            >
              {option.label}
            </span>
            {option.description && (
              <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5">
                {option.description}
              </span>
            )}
          </div>
        </motion.label>
      );
    };

    const renderCard = (option: RadioOption, optionId: string) => {
      const isSelected = value === option.value;
      const isGlass = variant === 'glass-cards';

      return (
        <motion.label
          key={option.value}
          htmlFor={optionId}
          className={cn(
            radioVariants({ variant: variant as 'cards' | 'glass-cards' }),
            isSelected
              ? isGlass
                ? 'border-mtu-turquoise-400/50 bg-mtu-turquoise-500/20'
                : 'border-mtu-turquoise-500 bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/10'
              : isGlass
              ? 'border-mtu-navy-200/30 dark:border-white/20 bg-mtu-navy-50/30 dark:bg-white/5 hover:bg-mtu-navy-100/50 dark:hover:bg-white/20'
              : 'border-mtu-gray-200 dark:border-mtu-navy-700 hover:border-mtu-gray-300',
            option.disabled && 'opacity-50 cursor-not-allowed',
            glow && isSelected && 'shadow-xl shadow-mtu-turquoise-500/30'
          )}
          whileHover={!option.disabled && animated ? { scale: 1.02 } : undefined}
          whileTap={!option.disabled && animated ? { scale: 0.98 } : undefined}
          transition={{ type: 'spring', stiffness: 400, damping: 17 }}
        >
          <input
            id={optionId}
            type="radio"
            name={groupName}
            value={option.value}
            checked={isSelected}
            onChange={() => !option.disabled && onChange?.(option.value)}
            disabled={option.disabled}
            aria-label={option.label}
            className="peer sr-only"
          />
          {option.icon && (
            <motion.div
              className={cn(
                'shrink-0 p-2 rounded-lg',
                isSelected
                  ? 'bg-mtu-turquoise-100 text-mtu-turquoise-600 dark:bg-mtu-turquoise-800 dark:text-mtu-turquoise-400'
                  : 'bg-mtu-gray-100 text-mtu-gray-500 dark:bg-mtu-navy-800 dark:text-mtu-gray-400'
              )}
              animate={isSelected ? { rotate: [0, 360] } : { rotate: 0 }}
              transition={{ duration: 0.5 }}
            >
              {renderIcon(option.icon)}
            </motion.div>
          )}
          <div className="flex-1">
            <div className={cn('font-medium text-mtu-navy-900 dark:text-white', radioVariants({ size }))}>
              {option.label}
            </div>
            {option.description && (
              <div className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
                {option.description}
              </div>
            )}
          </div>
          {renderRadio(option, isSelected)}
        </motion.label>
      );
    };

    const renderButton = (option: RadioOption, optionId: string) => {
      const isSelected = value === option.value;
      const isGlass = variant === 'glass-buttons';

      return (
        <motion.label
          key={option.value}
          htmlFor={optionId}
          className={cn(
            radioVariants({ variant: variant as 'buttons' | 'glass-buttons' }),
            sizeClasses[size || 'md'].padding,
            radioVariants({ size }),
            isSelected
              ? isGlass
                ? 'border-mtu-turquoise-400/50 bg-mtu-turquoise-500/30 text-mtu-navy-800 dark:text-white'
                : 'border-mtu-turquoise-500 bg-mtu-turquoise-500 text-white'
              : isGlass
              ? 'border-mtu-navy-200/30 dark:border-white/20 bg-mtu-navy-50/30 dark:bg-white/10 text-mtu-navy-700 dark:text-white hover:bg-mtu-navy-100/50 dark:hover:bg-white/20'
              : 'border-mtu-gray-300 dark:border-mtu-navy-700 bg-white dark:bg-mtu-navy-900 text-mtu-navy-700 dark:text-white hover:border-mtu-turquoise-400',
            option.disabled && 'opacity-50 cursor-not-allowed',
            glow && isSelected && 'shadow-lg shadow-mtu-turquoise-500/30'
          )}
          whileHover={!option.disabled && animated ? { scale: 1.02 } : undefined}
          whileTap={!option.disabled && animated ? { scale: 0.98 } : undefined}
          transition={{ type: 'spring', stiffness: 400, damping: 17 }}
        >
          <input
            id={optionId}
            type="radio"
            name={groupName}
            value={option.value}
            checked={isSelected}
            onChange={() => !option.disabled && onChange?.(option.value)}
            disabled={option.disabled}
            aria-label={option.label}
            className="sr-only"
          />
          {option.icon && renderIcon(option.icon)}
          <span>{option.label}</span>
          <AnimatePresence>
            {isSelected && animated && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              >
                <CheckCircle2 className="w-4 h-4 ml-1" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.label>
      );
    };

    return (
      <div className={cn('w-full space-y-2', className)} ref={ref}>
        {label && (
          <label className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200">
            {label}
          </label>
        )}

        <motion.div
          className={cn(
            'flex',
            orientation === 'horizontal' ? 'flex-row flex-wrap gap-3' : 'flex-col gap-3'
          )}
          role="radiogroup"
          initial={animated ? { opacity: 0, y: 20 } : undefined}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, staggerChildren: 0.1 }}
        >
          {options.map((option, index) => {
            const optionId = `${generatedId}-option-${index}`;
            if (variant === 'cards' || variant === 'glass-cards') return renderCard(option, optionId);
            if (variant === 'buttons' || variant === 'glass-buttons') return renderButton(option, optionId);
            return renderDefault(option, optionId);
          })}
        </motion.div>

        <AnimatePresence>
          {hasError && (
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="text-sm text-red-500 flex items-center gap-1.5"
              role="alert"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {error}
            </motion.p>
          )}

          {!hasError && hint && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400"
            >
              {hint}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

RadioGroup.displayName = 'RadioGroup';
export { radioVariants };