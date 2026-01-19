'use client';

import { forwardRef, useId, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { Check, Minus, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

const checkboxVariants = cva(
  [
    'relative rounded-lg border-2 transition-all duration-200',
    'flex items-center justify-center cursor-pointer',
    'focus-visible:ring-2 focus-visible:ring-offset-2',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'border-mtu-gray-300 bg-white',
          'hover:border-mtu-turquoise-400',
          'focus-visible:ring-mtu-turquoise-500/20',
          'dark:border-mtu-navy-600 dark:bg-mtu-navy-800',
        ].join(' '),
        glass: [
          'backdrop-blur-md',
          'bg-white/10 border-white/20',
          'hover:bg-white/20 hover:border-white/30',
          'focus-visible:ring-white/30',
          'dark:bg-white/5 dark:border-white/10',
        ].join(' '),
        'glass-light': [
          'backdrop-blur-md',
          'bg-white/80 border-mtu-gray-200/50',
          'hover:bg-white/90 hover:border-mtu-turquoise-400/50',
          'focus-visible:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-900/80 dark:border-white/10',
        ].join(' '),
      },
      size: {
        sm: 'h-4 w-4 rounded',
        md: 'h-5 w-5',
        lg: 'h-6 w-6',
        xl: 'h-7 w-7 rounded-xl',
      },
      checked: {
        true: [
          'bg-mtu-turquoise-500 border-mtu-turquoise-500',
          'hover:bg-mtu-turquoise-600 hover:border-mtu-turquoise-600',
          'dark:bg-mtu-turquoise-500 dark:border-mtu-turquoise-500',
        ].join(' '),
        false: '',
        indeterminate: [
          'bg-mtu-turquoise-500/80 border-mtu-turquoise-500/80',
          'hover:bg-mtu-turquoise-600/80 hover:border-mtu-turquoise-600/80',
        ].join(' '),
      },
    },
    compoundVariants: [
      {
        variant: 'glass',
        checked: true,
        className: 'bg-mtu-turquoise-500/30 border-mtu-turquoise-400/50',
      },
      {
        variant: 'glass-light',
        checked: true,
        className: 'bg-mtu-turquoise-500 border-mtu-turquoise-500',
      },
    ],
    defaultVariants: {
      variant: 'default',
      size: 'md',
      checked: false,
    },
  }
);

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'checked'>,
    VariantProps<typeof checkboxVariants> {
  label?: React.ReactNode;
  description?: string;
  error?: string;
  indeterminate?: boolean;
  icon?: LucideIcon;
  glow?: boolean;
  animated?: boolean;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      label,
      description,
      error,
      indeterminate = false,
      icon,
      glow = false,
      animated = true,
      variant,
      size,
      className,
      id,
      checked: checkedProp,
      disabled,
      onChange,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const checkboxId = id || generatedId;

    // Controlled/Uncontrolled pattern: checkedProp varsa controlled, yoksa uncontrolled
    const [internalChecked, setInternalChecked] = useState(false);
    const isControlled = checkedProp !== undefined;
    const isChecked = isControlled ? Boolean(checkedProp) : internalChecked;

    const [isHovered, setIsHovered] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      // Sadece uncontrolled modda internal state'i güncelle
      if (!isControlled) {
        setInternalChecked(e.target.checked);
      }
      onChange?.(e);
    };

    // checkedState: görsel stil için kullanılır
    const getCheckedState = (): boolean | 'indeterminate' => {
      if (indeterminate) return 'indeterminate';
      return isChecked;
    };
    const checkedState = getCheckedState();

    const IconComponent = icon || Check;
    const iconSizes = {
      sm: 'h-3 w-3',
      md: 'h-3.5 w-3.5',
      lg: 'h-4 w-4',
      xl: 'h-5 w-5',
    };

    return (
      <div className={cn('flex items-start gap-3', className)}>
        <div
          className="relative flex items-center justify-center"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <input
            ref={ref}
            type="checkbox"
            id={checkboxId}
            checked={isChecked}
            onChange={handleChange}
            disabled={disabled}
            className="peer sr-only"
                  {...{
                    'aria-checked': indeterminate ? 'mixed' : isChecked ? 'true' : 'false',
                  }}
            {...props}
          />
          
          <motion.label
            htmlFor={checkboxId}
            className={cn(
              checkboxVariants({ variant, size, checked: checkedState }),
              error && 'border-red-500 dark:border-red-500',
              disabled && 'opacity-50 cursor-not-allowed',
              glow && isChecked && 'shadow-lg shadow-mtu-turquoise-500/30'
            )}
                    whileHover={!disabled ? { scale: 1.05 } : undefined}
            whileTap={!disabled ? { scale: 0.95 } : undefined}
            transition={{ type: 'spring', stiffness: 400, damping: 17 }}
          >
            <AnimatePresence mode="wait">
              {(isChecked || indeterminate) && (
                <motion.div
                  key={indeterminate ? 'indeterminate' : 'checked'}
                  initial={animated ? { scale: 0, opacity: 0, rotate: -180 } : undefined}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={animated ? { scale: 0, opacity: 0, rotate: 180 } : undefined}
                  transition={{
                    type: 'spring',
                    stiffness: 500,
                    damping: 30,
                    duration: 0.2,
                  }}
                >
                  {indeterminate ? (
                    <Minus className={cn(iconSizes[size || 'md'], 'text-white')} strokeWidth={3} />
                  ) : (
                    <IconComponent className={cn(iconSizes[size || 'md'], 'text-white')} strokeWidth={3} />
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Ripple effect on check */}
            {animated && isChecked && !indeterminate && (
              <motion.div
                className="absolute inset-0 rounded-lg bg-mtu-turquoise-400"
                initial={{ scale: 0, opacity: 0.5 }}
                animate={{ scale: 2, opacity: 0 }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              />
            )}

            {/* Hover glow effect */}
            {glow && isHovered && (
              <motion.div
                className="absolute inset-0 rounded-lg"
                initial={{ opacity: 0 }}
                animate={{
                  opacity: [0, 0.2, 0],
                  boxShadow: [
                    '0 0 0 0px rgba(18, 167, 205, 0)',
                    '0 0 0 4px rgba(18, 167, 205, 0.1)',
                    '0 0 0 8px rgba(18, 167, 205, 0)',
                  ],
                }}
                transition={{ duration: 0.6 }}
              />
            )}
          </motion.label>
        </div>

        {(label || description || error) && (
          <div className="flex flex-col gap-0.5">
            {label && (
              <label
                htmlFor={checkboxId}
                className={cn(
                  'text-sm font-medium cursor-pointer select-none',
                  'text-mtu-navy-900 dark:text-white',
                  disabled && 'opacity-50 cursor-not-allowed'
                )}
              >
                {label}
              </label>
            )}
            {description && (
              <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 select-none">
                {description}
              </span>
            )}
            <AnimatePresence>
              {error && (
                <motion.span
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="text-sm text-red-500 mt-1 flex items-center gap-1"
                >
                  {error}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    );
  }
);

Checkbox.displayName = 'Checkbox';

// CheckboxGroup Component
export interface CheckboxGroupProps {
  children: React.ReactNode;
  label?: string;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export function CheckboxGroup({
  children,
  label,
  orientation = 'vertical',
  className,
}: CheckboxGroupProps) {
  return (
    <div className={cn('space-y-2', className)} role="group" aria-label={label}>
      {label && (
        <p className="text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200 mb-3">
          {label}
        </p>
      )}
      <div
        className={cn(
          orientation === 'horizontal' 
            ? 'flex flex-wrap gap-4' 
            : 'space-y-3'
        )}
      >
        {children}
      </div>
    </div>
  );
}

export { checkboxVariants };