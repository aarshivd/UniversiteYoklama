'use client';


import React, { forwardRef, useState, useRef, useEffect, useId, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva } from 'class-variance-authority';
import { AlertCircle, CheckCircle2, Copy, Check, RefreshCw, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

export interface CodeInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'value' | 'onChange'> {
  length?: number;
  value?: string;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  variant?: 'default' | 'filled' | 'glass' | 'glass-light' | 'minimal';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  id?: string;
  autoFocus?: boolean;
  isSuccess?: boolean;
  showCopyButton?: boolean;
  showResendButton?: boolean;
  resendCooldown?: number;
  onResend?: () => void;
  maskInput?: boolean;
  allowPaste?: boolean;
}

const codeInputVariants = cva(
  'text-center font-semibold rounded-xl transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        default: [
          'bg-white border-2 border-mtu-gray-300',
          'text-mtu-navy-900 placeholder:text-mtu-gray-400',
          'hover:border-mtu-gray-400',
          'focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-900 dark:border-mtu-navy-700 dark:text-white',
          'dark:hover:border-mtu-navy-600 dark:focus:border-mtu-turquoise-500',
        ].join(' '),
        filled: [
          'bg-mtu-gray-100 border-2 border-transparent',
          'text-mtu-navy-900 placeholder:text-mtu-gray-500',
          'hover:bg-mtu-gray-200',
          'focus:bg-white focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-800 dark:text-white',
          'dark:hover:bg-mtu-navy-700 dark:focus:bg-mtu-navy-900',
        ].join(' '),
        glass: [
          'backdrop-blur-lg',
          'bg-white/10 dark:bg-white/5',
          'border-2 border-white/20 dark:border-white/10',
          'text-white placeholder:text-white/60',
          'hover:bg-white/15 dark:hover:bg-white/10 hover:border-white/30',
          'focus:border-mtu-turquoise-400 focus:ring-2 focus:ring-mtu-turquoise-400/20',
        ].join(' '),
        'glass-light': [
          'backdrop-blur-md',
          'bg-white/80 dark:bg-mtu-navy-900/80',
          'border-2 border-mtu-gray-200/50 dark:border-white/10',
          'text-mtu-navy-900 dark:text-white',
          'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
          'hover:bg-white/90 dark:hover:bg-mtu-navy-900/90 hover:border-mtu-turquoise-400/50',
          'focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
        ].join(' '),
        minimal: [
          'bg-transparent border-b-2 border-mtu-gray-300',
          'text-mtu-navy-900 placeholder:text-mtu-gray-400',
          'hover:border-mtu-gray-400',
          'focus:border-mtu-turquoise-500',
          'dark:text-white dark:border-mtu-navy-600',
          'dark:hover:border-mtu-navy-500 dark:focus:border-mtu-turquoise-500',
          'rounded-none px-1',
        ].join(' '),
      },
      size: {
        sm: 'h-10 w-10 text-base',
        md: 'h-12 w-12 text-lg',
        lg: 'h-14 w-14 text-xl',
      },
      state: {
        default: '',
        error: 'border-red-500 focus:border-red-500 focus:ring-red-500/20',
        success: 'border-green-500 focus:border-green-500 focus:ring-green-500/20',
        filled: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
      state: 'default',
    },
  }
);

export const CodeInput = forwardRef<HTMLInputElement, CodeInputProps>(
  (
    {
      length = 6,
      value = '',
      onChange,
      onComplete,
      label,
      error,
      hint,
      disabled = false,
      variant = 'default',
      size = 'md',
      className,
      id,
      autoFocus = false,
      isSuccess = false,
      showCopyButton = false,
      showResendButton = false,
      resendCooldown = 60,
      onResend,
      maskInput = false,
      allowPaste = true,
      ...props
    },
    ref
  ) => {
    const [code, setCode] = useState<string[]>(new Array(length).fill(''));
    const [focusedIndex, setFocusedIndex] = useState<number>(-1);
    const [showMasked, setShowMasked] = useState(maskInput);
    const [resendTimer, setResendTimer] = useState(0);
    const [copied, setCopied] = useState(false);

    // Accessibility: Reduced motion support
    const reducedMotion = usePrefersReducedMotion();
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
    const generatedId = useId();
    const codeInputId = id || generatedId;
    const hasError = !!error;

    // Handle resend cooldown
    useEffect(() => {
      if (resendTimer > 0) {
        const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
        return () => clearTimeout(timer);
      }
    }, [resendTimer]);

    // Update code when value prop changes
    useEffect(() => {
      if (value) {
        const newCode = value.split('').slice(0, length);
        while (newCode.length < length) {
          newCode.push('');
        }
        setCode(newCode);
      } else {
        setCode(new Array(length).fill(''));
      }
    }, [value, length]);

    // Auto-focus first input
    useEffect(() => {
      if (autoFocus && inputRefs.current[0] && !disabled) {
        inputRefs.current[0].focus();
      }
    }, [autoFocus, disabled]);

    const getState = useCallback(() => {
      if (hasError) return 'error';
      if (isSuccess) return 'success';
      return 'default';
    }, [hasError, isSuccess]);

    const handleChange = useCallback(
      (index: number, digit: string) => {
        if (disabled) return;

        // Only allow digits
        const sanitized = digit.replace(/\D/g, '');
        if (sanitized.length > 1) return;

        const newCode = [...code];
        newCode[index] = sanitized;
        setCode(newCode);

        const newValue = newCode.join('');
        onChange?.(newValue);

        // Auto-focus next input
        if (sanitized && index < length - 1) {
          inputRefs.current[index + 1]?.focus();
          setFocusedIndex(index + 1);
        } else if (!sanitized && index > 0) {
          inputRefs.current[index - 1]?.focus();
          setFocusedIndex(index - 1);
        }

        // Call onComplete when all digits are filled
        if (newValue.length === length && !newValue.includes('')) {
          onComplete?.(newValue);
        }
      },
      [code, length, onChange, onComplete, disabled]
    );

    const handleKeyDown = useCallback(
      (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (disabled) return;

        switch (e.key) {
          case 'Backspace': {
            if (!code[index] && index > 0) {
              e.preventDefault();
              inputRefs.current[index - 1]?.focus();
              setFocusedIndex(index - 1);
            }
            break;
          }
          case 'ArrowLeft': {
            if (index > 0) {
              e.preventDefault();
              inputRefs.current[index - 1]?.focus();
              setFocusedIndex(index - 1);
            }
            break;
          }
          case 'ArrowRight': {
            if (index < length - 1) {
              e.preventDefault();
              inputRefs.current[index + 1]?.focus();
              setFocusedIndex(index + 1);
            }
            break;
          }
          case 'Enter': {
            e.preventDefault();
            // Focus next empty input or complete
            const nextEmptyIndex = code.findIndex(digit => !digit);
            if (nextEmptyIndex !== -1) {
              inputRefs.current[nextEmptyIndex]?.focus();
              setFocusedIndex(nextEmptyIndex);
            }
            break;
          }
        }
      },
      [code, length, disabled]
    );

    const handleFocus = useCallback((index: number) => {
      setFocusedIndex(index);
    }, []);

    const handleBlur = useCallback(() => {
      setFocusedIndex(-1);
    }, []);

    const handlePaste = useCallback(
      (e: React.ClipboardEvent) => {
        if (disabled || !allowPaste) return;

        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
        if (!pastedData) return;

        const newCode = pastedData.split('');
        while (newCode.length < length) {
          newCode.push('');
        }

        setCode(newCode);
        const newValue = newCode.join('');
        onChange?.(newValue);

        // Focus last filled input or next empty
        const lastFilledIndex = pastedData.length - 1;
        const focusIndex = Math.min(lastFilledIndex + 1, length - 1);
        inputRefs.current[focusIndex]?.focus();
        setFocusedIndex(focusIndex);

        if (newValue.length === length && !newValue.includes('')) {
          onComplete?.(newValue);
        }
      },
      [length, onChange, onComplete, disabled, allowPaste]
    );

    const handleCopy = useCallback(async () => {
      const fullCode = code.join('');
      if (fullCode) {
        try {
          await navigator.clipboard.writeText(fullCode);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch (err) {
          console.error('Failed to copy code:', err);
        }
      }
    }, [code]);

    const handleResend = useCallback(() => {
      if (resendTimer === 0 && onResend) {
        onResend();
        setResendTimer(resendCooldown);
      }
    }, [resendTimer, resendCooldown, onResend]);

    const toggleMask = useCallback(() => {
      setShowMasked(!showMasked);
    }, [showMasked]);

    const filledDigits = code.filter(digit => digit !== '').length;
    const completionPercentage = (filledDigits / length) * 100;

    return (
      <div className={cn('w-full space-y-4', className)}>
        {label && (
          <div className="flex items-center justify-between">
            <label
              htmlFor={codeInputId}
              className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200"
            >
              {label}
            </label>
            {showCopyButton && code.some(Boolean) && (
              <motion.button
                type="button"
                onClick={handleCopy}
                className={cn(
                  'text-xs flex items-center gap-1 transition-colors',
                  copied
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-mtu-turquoise-600 hover:text-mtu-turquoise-700 dark:text-mtu-turquoise-400 dark:hover:text-mtu-turquoise-300'
                )}
                whileHover={reducedMotion ? undefined : { scale: 1.05 }}
                whileTap={reducedMotion ? undefined : { scale: 0.95 }}
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Kopyalandı!' : 'Kopyala'}
              </motion.button>
            )}
          </div>
        )}

        {/* Progress indicator */}
        <div className="flex items-center justify-center gap-2">
          <div className="flex-1 max-w-xs">
            <div className="w-full bg-mtu-gray-200 dark:bg-mtu-navy-700 rounded-full h-1">
              <motion.div
                className="bg-linear-to-r from-mtu-turquoise-400 to-mtu-turquoise-600 h-1 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${completionPercentage}%` }}
                transition={{ duration: reducedMotion ? 0 : 0.3 }}
              />
            </div>
          </div>
          <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 min-w-8 text-center">
            {filledDigits}/{length}
          </span>
        </div>

        <div className="flex items-center justify-center gap-3">
          {code.map((digit, index) => (
            <motion.div
              key={`digit-${index}`}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: -10 }}
              animate={{
                opacity: 1,
                scale: focusedIndex === index && !reducedMotion ? 1.05 : 1,
                y: 0,
              }}
              transition={reducedMotion
                ? { duration: 0 }
                : {
                    delay: index * 0.05,
                    type: 'spring',
                    stiffness: 300,
                    damping: 20
                  }
              }
              className="relative"
            >
              <input
                ref={(el) => {
                  inputRefs.current[index] = el;
                  if (index === 0 && ref) {
                    if (typeof ref === 'function') {
                      ref(el);
                    } else {
                      ref.current = el;
                    }
                  }
                }}
                id={index === 0 ? codeInputId : undefined}
                type={showMasked ? 'password' : 'text'}
                inputMode="numeric"
                maxLength={1}
                value={showMasked && digit ? '•' : digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onFocus={() => handleFocus(index)}
                onBlur={handleBlur}
                onPaste={handlePaste}
                disabled={disabled}
                className={cn(
                  codeInputVariants({
                    variant,
                    size,
                    state: getState(),
                  }),
                  'caret-mtu-turquoise-500',
                  focusedIndex === index && 'ring-2 ring-mtu-turquoise-500/20'
                )}
                aria-label={`Digit ${index + 1} of ${length}`}
                {...props}
              />

              {/* Animated underline for minimal variant */}
              {variant === 'minimal' && (
                <motion.div
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-mtu-turquoise-500"
                  initial={{ scaleX: 0 }}
                  animate={{
                    scaleX: focusedIndex === index || digit ? 1 : 0,
                  }}
                  transition={{ duration: reducedMotion ? 0 : 0.2 }}
                />
              )}

              {/* Success checkmark */}
              <AnimatePresence>
                {isSuccess && digit && (
                  <motion.div
                    initial={reducedMotion ? { opacity: 0 } : { scale: 0, opacity: 0 }}
                    animate={reducedMotion ? { opacity: 1 } : { scale: 1, opacity: 1 }}
                    exit={reducedMotion ? { opacity: 0 } : { scale: 0, opacity: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.2 }}
                    className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center"
                  >
                    <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}

          {/* Mask toggle button */}
          {maskInput && code.some(Boolean) && (
            <motion.button
              type="button"
              onClick={toggleMask}
              className="p-2 text-mtu-gray-400 hover:text-mtu-turquoise-500 transition-colors"
              whileHover={reducedMotion ? undefined : { scale: 1.05 }}
              whileTap={reducedMotion ? undefined : { scale: 0.95 }}
              aria-label={showMasked ? 'Kodu göster' : 'Kodu gizle'}
            >
              {showMasked ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </motion.button>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-center gap-4">
          {showResendButton && (
            <motion.button
              type="button"
              onClick={handleResend}
              disabled={resendTimer > 0}
              className={cn(
                'flex items-center gap-2 px-4 py-2 text-sm rounded-lg transition-all duration-200',
                resendTimer > 0
                  ? 'text-mtu-gray-400 cursor-not-allowed'
                  : 'text-mtu-turquoise-600 hover:text-mtu-turquoise-700 hover:bg-mtu-turquoise-50 dark:text-mtu-turquoise-400 dark:hover:text-mtu-turquoise-300 dark:hover:bg-mtu-turquoise-900/20'
              )}
              whileHover={resendTimer === 0 && !reducedMotion ? { scale: 1.02 } : undefined}
              whileTap={resendTimer === 0 && !reducedMotion ? { scale: 0.98 } : undefined}
            >
              <RefreshCw className={cn('w-4 h-4', resendTimer > 0 && !reducedMotion && 'animate-spin')} />
              {resendTimer > 0 ? `${resendTimer}s` : 'Tekrar Gönder'}
            </motion.button>
          )}
        </div>

        {/* Error message */}
        <AnimatePresence>
          {hasError && (
            <motion.p
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
              className="text-sm text-red-500 flex items-center justify-center gap-1.5"
              role="alert"
              aria-live="assertive"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Success message */}
        <AnimatePresence>
          {isSuccess && !hasError && (
            <motion.p
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
              className="text-sm text-green-600 flex items-center justify-center gap-1.5"
              role="status"
              aria-live="polite"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              Kod başarıyla doğrulandı
            </motion.p>
          )}
        </AnimatePresence>

        {/* Hint message */}
        {!hasError && !isSuccess && hint && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
            className="text-sm text-center text-mtu-gray-500 dark:text-mtu-gray-400"
          >
            {hint}
          </motion.p>
        )}

        {/* Helper text */}
        <div className="text-xs text-center text-mtu-gray-400 dark:text-mtu-gray-500">
          {allowPaste && 'Kodu yapıştırabilirsiniz • '}
          Otomatik geçiş aktif
        </div>
      </div>
    );
  }
);

CodeInput.displayName = 'CodeInput';