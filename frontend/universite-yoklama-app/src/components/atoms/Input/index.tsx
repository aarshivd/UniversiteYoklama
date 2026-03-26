'use client';


import { forwardRef, useState, useId, useRef, useEffect, isValidElement, createElement } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, AlertCircle, CheckCircle2, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

const inputVariants = cva(
  [
    'w-full rounded-xl border',
    'px-4 py-2.5',
    'text-sm font-medium',
    'transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-offset-0',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    'placeholder:font-normal',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-white/80 backdrop-blur-sm border-mtu-navy-200/40',
          'text-mtu-navy-900 placeholder:text-mtu-gray-400',
          'hover:border-mtu-navy-300/60 hover:bg-white/90',
          'focus:border-mtu-turquoise-500 focus:bg-white focus:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-900/60 dark:backdrop-blur-sm dark:border-mtu-navy-700',
          'dark:text-white dark:placeholder:text-mtu-gray-500',
          'dark:hover:border-mtu-navy-600 dark:hover:bg-mtu-navy-900/70',
          'dark:focus:border-mtu-turquoise-500 dark:focus:bg-mtu-navy-900/80',
        ].join(' '),
        filled: [
          'bg-mtu-gray-100 border-transparent',
          'text-mtu-navy-900 placeholder:text-mtu-gray-500',
          'hover:bg-mtu-gray-200',
          'focus:bg-white focus:border-mtu-turquoise-500 focus:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-800 dark:text-white',
          'dark:hover:bg-mtu-navy-700',
          'dark:focus:bg-mtu-navy-900',
        ].join(' '),
        glass: [
          'backdrop-blur-lg',
          'bg-white/10 dark:bg-white/5',
          'border-white/20 dark:border-white/10',
          'text-white placeholder:text-white/60',
          'focus:border-mtu-turquoise-400 focus:ring-mtu-turquoise-400/20',
          'hover:bg-white/15 dark:hover:bg-white/10',
        ].join(' '),
        'glass-light': [
          'backdrop-blur-md',
          'bg-mtu-gray-50/60 dark:bg-mtu-navy-900/80',
          'border-mtu-navy-200/40 dark:border-white/10',
          'text-mtu-navy-900 dark:text-white',
          'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
          'hover:bg-white/80 dark:hover:bg-mtu-navy-900/90',
          'focus:border-mtu-turquoise-500 focus:ring-mtu-turquoise-500/20',
        ].join(' '),
        error: [
          'bg-red-50 border-red-500',
          'text-mtu-navy-900 placeholder:text-mtu-gray-400',
          'focus:border-red-500 focus:ring-red-500/20',
          'dark:bg-red-950/30 dark:border-red-500',
        ].join(' '),
        success: [
          'bg-emerald-50 border-emerald-500',
          'text-mtu-navy-900 placeholder:text-mtu-gray-400',
          'focus:border-emerald-500 focus:ring-emerald-500/20',
          'dark:bg-emerald-950/30 dark:border-emerald-500',
        ].join(' '),
      },
      inputSize: {
        sm: 'h-9 text-xs px-3',
        md: 'h-10 text-sm px-4',
        lg: 'h-11 text-base px-4',
        xl: 'h-12 text-base px-5',
      },
      floatingLabel: {
        true: 'pt-6 pb-1',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      inputSize: 'md',
      floatingLabel: false,
    },
  }
);

const labelVariants = cva(
  'block font-medium transition-all duration-200',
  {
    variants: {
      floating: {
        true: [
          'absolute left-4 pointer-events-none origin-left',
          'peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2',
          'peer-placeholder-shown:text-sm peer-placeholder-shown:text-mtu-gray-500',
          'peer-focus:top-2 peer-focus:-translate-y-0',
          'peer-focus:text-xs peer-focus:text-mtu-turquoise-600',
          'peer-focus:font-semibold',
        ].join(' '),
        false: 'text-sm text-mtu-navy-700 dark:text-mtu-gray-200 mb-1.5',
      },
      hasValue: {
        true: 'top-2 -translate-y-0 text-xs text-mtu-turquoise-600 font-semibold',
        false: '',
      },
    },
    defaultVariants: {
      floating: false,
      hasValue: false,
    },
  }
);

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode | LucideIcon;
  rightIcon?: React.ReactNode | LucideIcon;
  showSuccessIcon?: boolean;
  floatingLabel?: boolean;
  glow?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      variant,
      inputSize,
      label,
      error,
      hint,
      leftIcon,
      rightIcon,
      showSuccessIcon,
      floatingLabel = false,
      glow = false,
      type = 'text',
      className,
      id,
      value,
      defaultValue,
      onChange,
      onFocus,
      onBlur,
      placeholder,
      disabled,
      ...props
    },
    ref
  ) => {
  
    const [showPassword, setShowPassword] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [hasValue, setHasValue] = useState(
      !!(value || defaultValue)
    );
    const generatedId = useId();
    const inputId = id || generatedId;
    const inputRef = useRef<HTMLInputElement>(null);

    const isPassword = type === 'password';
    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;
    const hasError = !!error;
    const hasSuccess = showSuccessIcon && !hasError;

    // Update hasValue when value changes
    useEffect(() => {
  
      setHasValue(!!(value || inputRef.current?.value));
    }, [value]);

    // Render icons - check if already a React element, otherwise create one
    const LeftIconComponent = leftIcon && (
      isValidElement(leftIcon)
        ? leftIcon
        : createElement(leftIcon as LucideIcon, { className: 'h-4 w-4 text-mtu-gray-400' })
    );

    const RightIconComponent = rightIcon && (
      isValidElement(rightIcon)
        ? rightIcon
        : createElement(rightIcon as LucideIcon, { className: 'h-4 w-4 text-mtu-gray-400' })
    );

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
  
      setIsFocused(true);
      onFocus?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
  
      setIsFocused(false);
      setHasValue(!!e.target.value);
      onBlur?.(e);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  
      setHasValue(!!e.target.value);
      onChange?.(e);
    };

    const shouldFloatLabel = floatingLabel && (isFocused || hasValue || placeholder);

    return (
      <div className="w-full">
        {label && !floatingLabel && (
          <label
            htmlFor={inputId}
            className={cn(labelVariants({ floating: false }))}
          >
            {label}
          </label>
        )}

        <div className="relative">
          {label && floatingLabel && (
            <motion.label
              htmlFor={inputId}
              className={cn(
                'absolute left-4 pointer-events-none origin-left transition-all duration-200',
                'text-mtu-gray-500 dark:text-mtu-gray-400',
                shouldFloatLabel
                  ? 'top-2 -translate-y-0 scale-90 text-xs text-mtu-turquoise-600 dark:text-mtu-turquoise-400 font-semibold'
                  : 'top-1/2 -translate-y-1/2 scale-100 text-sm'
              )}
              animate={{
                y: shouldFloatLabel ? '-0%' : '-50%',
                scale: shouldFloatLabel ? 0.85 : 1,
              }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            >
              {label}
            </motion.label>
          )}

          <input
            ref={(node) => {
  
              inputRef.current = node;
              if (ref) {
                if (typeof ref === 'function') ref(node);
                else ref.current = node;
              }
            }}
            id={inputId}
            type={inputType}
            value={value}
            defaultValue={defaultValue}
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={floatingLabel ? undefined : placeholder}
            disabled={disabled}
            className={cn(
              inputVariants({
                variant: hasError ? 'error' : hasSuccess ? 'success' : variant,
                inputSize,
                floatingLabel,
              }),
              LeftIconComponent && 'pl-10',
              (rightIcon || isPassword || hasError || hasSuccess) && 'pr-10',
              glow && isFocused && 'shadow-lg shadow-mtu-turquoise-500/25',
              floatingLabel && label && 'pt-6 pb-1.5',
              'peer',
              className
            )}
            {...(hasError && { 'aria-invalid': 'true' })}
            aria-describedby={
              hasError ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
            }
            {...props}
          />

          {/* Left side icon - rendered AFTER input so it appears above backdrop-blur */}
          {LeftIconComponent && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              {LeftIconComponent}
            </div>
          )}

          {/* Right side icons */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <AnimatePresence mode="wait">
              {hasError && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.15 }}
                >
                  <AlertCircle className="h-4 w-4 text-red-500" />
                </motion.div>
              )}
              {hasSuccess && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8, rotate: -180 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.3, type: 'spring' }}
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </motion.div>
              )}
            </AnimatePresence>

            {isPassword && (
              <motion.button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-mtu-gray-400 hover:text-mtu-turquoise-500 transition-colors p-1 rounded-lg hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800"
                tabIndex={-1}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </motion.button>
            )}

            {!isPassword && !hasError && !hasSuccess && RightIconComponent}
          </div>

          {/* Focus glow effect */}
          {glow && (
            <motion.div
              className="absolute inset-0 rounded-xl pointer-events-none"
              initial={false}
              animate={{
                boxShadow: isFocused
                  ? '0 0 0 3px rgba(18, 167, 205, 0.1)'
                  : '0 0 0 0px rgba(18, 167, 205, 0)',
              }}
              transition={{ duration: 0.2 }}
            />
          )}
        </div>

        {/* Error message */}
        <AnimatePresence mode="wait">
          {hasError && (
            <motion.p
              initial={{ opacity: 0, y: -10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -10, height: 0 }}
              transition={{ duration: 0.2 }}
              id={`${inputId}-error`}
              className="text-sm text-red-600 dark:text-red-400 flex items-center gap-1.5 mt-1.5"
              role="alert"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {error}
            </motion.p>
          )}

          {/* Hint message */}
          {!hasError && hint && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              id={`${inputId}-hint`}
              className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-1.5"
            >
              {hint}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

Input.displayName = 'Input';

// InputGroup Component
export interface InputGroupProps {
  children: React.ReactNode;
  className?: string;
}

export function InputGroup({ children, className }: InputGroupProps) {
  return (
    <div className={cn('space-y-4', className)}>
      {children}
    </div>
  );
}

// InputAddon Component
export interface InputAddonProps {
  children: React.ReactNode;
  position?: 'left' | 'right';
  className?: string;
}

export function InputAddon({ children, position = 'left', className }: InputAddonProps) {
  return (
    <div className={cn(
      'flex items-center px-3 rounded-xl',
      'bg-mtu-gray-100 dark:bg-mtu-navy-800',
      'border border-mtu-gray-300 dark:border-mtu-navy-700',
      'text-mtu-gray-600 dark:text-mtu-gray-400',
      position === 'left' ? 'rounded-r-none border-r-0' : 'rounded-l-none border-l-0',
      className
    )}>
      {children}
    </div>
  );
}

export { inputVariants, labelVariants };

// Add React import for types
import type React from 'react';
