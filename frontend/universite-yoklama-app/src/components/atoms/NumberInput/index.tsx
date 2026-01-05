'use client';

import { forwardRef, useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface NumberInputProps {
  value?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  showButtons?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'filled' | 'glass';
  suffix?: string;
  prefix?: string;
  className?: string;
}

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      value = 0,
      onChange,
      min = -Infinity,
      max = Infinity,
      step = 1,
      label,
      error,
      hint,
      disabled = false,
      showButtons = true,
      size = 'md',
      variant = 'default',
      suffix,
      prefix,
      className,
    },
    ref
  ) => {
    const [localValue, setLocalValue] = useState(value);
    const hasError = !!error;

    useEffect(() => {
      setLocalValue(value);
    }, [value]);

    const updateValue = useCallback(
      (newValue: number) => {
        const clampedValue = Math.min(Math.max(newValue, min), max);
        setLocalValue(clampedValue);
        onChange?.(clampedValue);
      },
      [min, max, onChange]
    );

    const increment = () => updateValue(localValue + step);
    const decrement = () => updateValue(localValue - step);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const inputValue = e.target.value;
      if (inputValue === '' || inputValue === '-') {
        setLocalValue(0);
        return;
      }
      const parsed = parseFloat(inputValue);
      if (!isNaN(parsed)) {
        updateValue(parsed);
      }
    };

    const sizeClasses = {
      sm: 'h-9 text-sm',
      md: 'h-10 text-base',
      lg: 'h-12 text-lg',
    };

    const buttonSizeClasses = {
      sm: 'w-8 h-8',
      md: 'w-10 h-10',
      lg: 'w-12 h-12',
    };

    const variantClasses = {
      default: cn(
        'bg-white border-mtu-gray-300',
        'focus-within:border-mtu-turquoise-500 focus-within:ring-2 focus-within:ring-mtu-turquoise-500/20',
        'dark:bg-mtu-navy-900 dark:border-mtu-navy-700',
        hasError && 'border-red-500'
      ),
      filled: cn(
        'bg-mtu-gray-100 border-transparent',
        'focus-within:bg-white focus-within:border-mtu-turquoise-500',
        'dark:bg-mtu-navy-800',
        hasError && 'bg-red-50'
      ),
      glass: cn(
        'glass border-white/20',
        'focus-within:border-mtu-turquoise-400',
        hasError && 'border-red-500/50'
      ),
    };

    return (
      <div className={cn('w-full space-y-1.5', className)}>
        {label && (
          <label className="block text-sm font-medium text-mtu-navy-900 dark:text-white">
            {label}
          </label>
        )}

        <div className={cn(
          'flex items-center overflow-hidden rounded-xl border',
          'transition-all duration-200',
          variantClasses[variant]
        )}>
          {/* Decrement Button */}
          {showButtons && (
            <motion.button
              type="button"
              onClick={decrement}
              disabled={disabled || localValue <= min}
              whileTap={{ scale: 0.95 }}
              className={cn(
                'flex items-center justify-center shrink-0',
                'bg-mtu-gray-100 dark:bg-mtu-navy-800',
                'text-mtu-navy-600 dark:text-mtu-gray-300',
                'hover:bg-mtu-gray-200 dark:hover:bg-mtu-navy-700',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                'transition-colors duration-150',
                buttonSizeClasses[size]
              )}
            >
              <Minus className="w-4 h-4" />
            </motion.button>
          )}

          {/* Input */}
          <div className={cn('relative flex-1 flex items-center', sizeClasses[size])}>
            {prefix && (
              <span className="absolute left-3 text-sm text-mtu-gray-500 dark:text-mtu-gray-400 pointer-events-none">
                {prefix}
              </span>
            )}
            <input
              ref={ref}
              type="number"
              value={localValue}
              onChange={handleInputChange}
              disabled={disabled}
              min={min}
              max={max}
              step={step}
              placeholder={label ? label : 'Enter a number'}
              className={cn(
                'w-full h-full bg-transparent border-0',
                'text-center font-medium',
                'text-mtu-navy-900 dark:text-white',
                'focus:outline-none',
                'disabled:cursor-not-allowed disabled:opacity-50',
                '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none',
                prefix && 'pl-8',
                suffix && 'pr-8'
              )}
            />
            {suffix && (
              <span className="absolute right-3 text-sm text-mtu-gray-500 dark:text-mtu-gray-400 pointer-events-none">
                {suffix}
              </span>
            )}
          </div>

          {/* Increment Button */}
          {showButtons && (
            <motion.button
              type="button"
              onClick={increment}
              disabled={disabled || localValue >= max}
              whileTap={{ scale: 0.95 }}
              className={cn(
                'flex items-center justify-center shrink-0',
                'bg-mtu-gray-100 dark:bg-mtu-navy-800',
                'text-mtu-navy-600 dark:text-mtu-gray-300',
                'hover:bg-mtu-gray-200 dark:hover:bg-mtu-navy-700',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                'transition-colors duration-150',
                buttonSizeClasses[size]
              )}
            >
              <Plus className="w-4 h-4" />
            </motion.button>
          )}
        </div>

        {hasError && (
          <p className="flex items-center gap-1.5 text-xs text-red-500">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {error}
          </p>
        )}

        {!hasError && hint && (
          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{hint}</p>
        )}
      </div>
    );
  }
);

NumberInput.displayName = 'NumberInput';
