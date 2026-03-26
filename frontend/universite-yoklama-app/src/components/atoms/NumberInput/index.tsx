'use client';


import React, { forwardRef, useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva } from 'class-variance-authority';
import { Minus, Plus, AlertCircle, DollarSign, Percent, Hash, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface NumberInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'> {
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
  variant?: 'default' | 'filled' | 'glass' | 'glass-light';
  size?: 'sm' | 'md' | 'lg';
  suffix?: string;
  prefix?: string;
  icon?: LucideIcon;
  format?: 'number' | 'currency' | 'percentage';
  locale?: string;
  compact?: boolean;
  className?: string;
}

const numberInputVariants = cva(
  [
    'w-full rounded-xl border',
    'flex items-center overflow-hidden',
    'transition-all duration-200',
    'focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-0',
    'disabled:opacity-50 disabled:cursor-not-allowed',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-white border-mtu-gray-300',
          'text-mtu-navy-900 placeholder:text-mtu-gray-400',
          'hover:border-mtu-gray-400',
          'focus-within:border-mtu-turquoise-500 focus-within:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-900 dark:border-mtu-navy-700 dark:text-white',
          'dark:hover:border-mtu-navy-600 dark:focus-within:border-mtu-turquoise-500',
        ].join(' '),
        filled: [
          'bg-mtu-gray-100 border-transparent',
          'text-mtu-navy-900 placeholder:text-mtu-gray-500',
          'hover:bg-mtu-gray-200',
          'focus-within:bg-white focus-within:border-mtu-turquoise-500 focus-within:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-800 dark:text-white',
          'dark:hover:bg-mtu-navy-700 dark:focus-within:bg-mtu-navy-900',
        ].join(' '),
        glass: [
          'backdrop-blur-lg',
          'bg-white/10 dark:bg-white/5',
          'border-white/20 dark:border-white/10',
          'text-white placeholder:text-white/60',
          'hover:bg-white/15 dark:hover:bg-white/10',
          'focus-within:border-mtu-turquoise-400 focus-within:ring-mtu-turquoise-400/20',
        ].join(' '),
        'glass-light': [
          'backdrop-blur-md',
          'bg-white/80 dark:bg-mtu-navy-900/80',
          'border-mtu-gray-200/50 dark:border-white/10',
          'text-mtu-navy-900 dark:text-white',
          'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
          'hover:bg-white/90 dark:hover:bg-mtu-navy-900/90',
          'focus-within:border-mtu-turquoise-500 focus-within:ring-mtu-turquoise-500/20',
        ].join(' '),
      },
      size: {
        sm: 'h-9 text-sm',
        md: 'h-10 text-base',
        lg: 'h-12 text-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

const buttonVariants = cva(
  [
    'flex items-center justify-center shrink-0',
    'transition-all duration-200',
    'disabled:opacity-50 disabled:cursor-not-allowed',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-mtu-gray-100 dark:bg-mtu-navy-800',
          'text-mtu-navy-600 dark:text-mtu-gray-300',
          'hover:bg-mtu-gray-200 dark:hover:bg-mtu-navy-700',
          'active:bg-mtu-gray-300 dark:active:bg-mtu-navy-600',
        ].join(' '),
        glass: [
          'bg-white/20 text-white',
          'hover:bg-white/30',
          'active:bg-white/40',
        ].join(' '),
      },
      size: {
        sm: 'w-8 h-8',
        md: 'w-10 h-10',
        lg: 'w-12 h-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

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
      variant = 'default',
      size = 'md',
      suffix,
      prefix,
      icon: Icon,
      format = 'number',
      locale = 'tr-TR',
      compact = false,
      className,
      ...props
    },
    ref
  ) => {
    const [localValue, setLocalValue] = useState(value);
    const [isFocused, setIsFocused] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const hasError = !!error;
    const isGlass = variant === 'glass' || variant === 'glass-light';

    // Update local value when prop changes
    useEffect(() => {
      setLocalValue(value);
    }, [value]);

    const formatValue = useCallback((val: number): string => {
      if (format === 'currency') {
        return new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: 'TRY',
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        }).format(val);
      } else if (format === 'percentage') {
        return `${val}%`;
      }
      return val.toString();
    }, [format, locale]);

    const parseValue = useCallback((str: string): number => {
      if (format === 'currency') {
        // Remove currency symbols and format
        const cleaned = str.replace(/[^\d.,]/g, '').replace(',', '.');
        return parseFloat(cleaned) || 0;
      } else if (format === 'percentage') {
        const cleaned = str.replace('%', '');
        return parseFloat(cleaned) || 0;
      }
      return parseFloat(str) || 0;
    }, [format]);

    const updateValue = useCallback(
      (newValue: number) => {
        const clampedValue = Math.min(Math.max(newValue, min), max);
        setLocalValue(clampedValue);
        onChange?.(clampedValue);
      },
      [min, max, onChange]
    );

    const increment = useCallback(() => {
      updateValue(localValue + step);
    }, [localValue, step, updateValue]);

    const decrement = useCallback(() => {
      updateValue(localValue - step);
    }, [localValue, step, updateValue]);

    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const inputValue = e.target.value;
        if (inputValue === '' || inputValue === '-') {
          setLocalValue(0);
          return;
        }
        const parsed = parseValue(inputValue);
        if (!isNaN(parsed)) {
          updateValue(parsed);
        }
      },
      [parseValue, updateValue]
    );

    const handleFocus = useCallback(() => {
      setIsFocused(true);
    }, []);

    const handleBlur = useCallback(() => {
      setIsFocused(false);
    }, []);

    const getIcon = useCallback(() => {
      if (Icon) return Icon;
      if (format === 'currency') return DollarSign;
      if (format === 'percentage') return Percent;
      return Hash;
    }, [Icon, format]);

    const IconComponent = getIcon();
    const canIncrement = !disabled && localValue < max;
    const canDecrement = !disabled && localValue > min;

    return (
      <div className={cn('w-full space-y-2', className)}>
        {label && (
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200">
              {label}
            </label>
            {!compact && (
              <motion.div
                className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                {min !== -Infinity && `Min: ${formatValue(min)} `}
                {max !== Infinity && `Max: ${formatValue(max)}`}
              </motion.div>
            )}
          </div>
        )}

        <motion.div
          className={cn(numberInputVariants({ variant: hasError ? 'default' : variant, size }))}
          whileFocus={{ scale: 1.01 }}
          transition={{ duration: 0.2 }}
        >
          {/* Decrement Button */}
          {showButtons && (
            <motion.button
              type="button"
              onClick={decrement}
              disabled={!canDecrement}
              className={cn(buttonVariants({ variant: isGlass ? 'glass' : 'default', size }))}
              whileHover={canDecrement ? { scale: 1.05 } : undefined}
              whileTap={canDecrement ? { scale: 0.95 } : undefined}
            >
              <Minus className="w-4 h-4" />
            </motion.button>
          )}

          {/* Input Section */}
          <div className="relative flex-1 flex items-center px-3">
            {/* Icon */}
            {(Icon || prefix) && (
              <div className="flex items-center gap-2 mr-2">
                {IconComponent && (
                  <IconComponent
                    className={cn(
                      'w-4 h-4 shrink-0',
                      isGlass ? 'text-white/60' : 'text-mtu-gray-400'
                    )}
                  />
                )}
                {prefix && (
                  <span className={cn(
                    'text-sm font-medium',
                    isGlass ? 'text-white/80' : 'text-mtu-gray-600 dark:text-mtu-gray-300'
                  )}>
                    {prefix}
                  </span>
                )}
              </div>
            )}

            {/* Input */}
            <input
              ref={(el) => {
                inputRef.current = el;
                if (typeof ref === 'function') ref(el);
                else if (ref) ref.current = el;
              }}
              type="text"
              value={isFocused || format === 'number' ? localValue.toString() : formatValue(localValue)}
              onChange={handleInputChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
              disabled={disabled}
              placeholder={label ? `${label}...` : 'Enter a number'}
              className={cn(
                'flex-1 bg-transparent border-0 outline-none text-center font-medium',
                'text-mtu-navy-900 dark:text-white',
                'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
                'disabled:cursor-not-allowed',
                '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
              )}
              {...props}
            />

            {/* Suffix */}
            {suffix && (
              <span className={cn(
                'ml-2 text-sm font-medium',
                isGlass ? 'text-white/80' : 'text-mtu-gray-600 dark:text-mtu-gray-300'
              )}>
                {suffix}
              </span>
            )}
          </div>

          {/* Increment Button */}
          {showButtons && (
            <motion.button
              type="button"
              onClick={increment}
              disabled={!canIncrement}
              className={cn(buttonVariants({ variant: isGlass ? 'glass' : 'default', size }))}
              whileHover={canIncrement ? { scale: 1.05 } : undefined}
              whileTap={canIncrement ? { scale: 0.95 } : undefined}
            >
              <Plus className="w-4 h-4" />
            </motion.button>
          )}
        </motion.div>

        {/* Progress indicator for range */}
        {min !== -Infinity && max !== Infinity && !compact && (
          <div className="px-1">
            <div className="w-full bg-mtu-gray-200 dark:bg-mtu-navy-700 rounded-full h-1">
              <motion.div
                className="bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600 h-1 rounded-full"
                initial={{ width: 0 }}
                animate={{
                  width: `${((localValue - min) / (max - min)) * 100}%`
                }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <div className="flex justify-between text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
              <span>{formatValue(min)}</span>
              <span>{formatValue(max)}</span>
            </div>
          </div>
        )}

        {/* Error message */}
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
        </AnimatePresence>

        {/* Hint message */}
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

        {/* Quick actions */}
        {!compact && showButtons && (
          <motion.div
            className="flex justify-center gap-2 mt-2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <motion.button
              type="button"
              onClick={() => updateValue(min)}
              disabled={disabled || localValue === min}
              className="text-xs text-mtu-turquoise-600 hover:text-mtu-turquoise-700 dark:text-mtu-turquoise-400 dark:hover:text-mtu-turquoise-300 px-2 py-1 rounded hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-turquoise-900/20 transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Min
            </motion.button>
            <motion.button
              type="button"
              onClick={() => updateValue(max)}
              disabled={disabled || localValue === max}
              className="text-xs text-mtu-turquoise-600 hover:text-mtu-turquoise-700 dark:text-mtu-turquoise-400 dark:hover:text-mtu-turquoise-300 px-2 py-1 rounded hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-turquoise-900/20 transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Max
            </motion.button>
            <motion.button
              type="button"
              onClick={() => updateValue((min + max) / 2)}
              disabled={disabled}
              className="text-xs text-mtu-gray-600 hover:text-mtu-gray-700 dark:text-mtu-gray-400 dark:hover:text-mtu-gray-300 px-2 py-1 rounded hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800 transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Ortala
            </motion.button>
          </motion.div>
        )}
      </div>
    );
  }
);

NumberInput.displayName = 'NumberInput';

// Currency Input Preset
export const CurrencyInput = forwardRef<HTMLInputElement, Omit<NumberInputProps, 'format'>>(
  (props, ref) => (
    <NumberInput
      ref={ref}
      format="currency"
      icon={DollarSign}
      step={0.01}
      min={0}
      {...props}
    />
  )
);

CurrencyInput.displayName = 'CurrencyInput';

// Percentage Input Preset
export const PercentageInput = forwardRef<HTMLInputElement, Omit<NumberInputProps, 'format'>>(
  (props, ref) => (
    <NumberInput
      ref={ref}
      format="percentage"
      icon={Percent}
      min={0}
      max={100}
      suffix="%"
      {...props}
    />
  )
);

PercentageInput.displayName = 'PercentageInput';