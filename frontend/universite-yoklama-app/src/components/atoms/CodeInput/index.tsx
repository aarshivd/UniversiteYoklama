import { forwardRef, useState, useRef, useEffect, useId } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface CodeInputProps {
  length?: number;
  value?: string;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  variant?: 'default' | 'filled' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  id?: string;
  autoFocus?: boolean;
  isSuccess?: boolean;
}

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
    },
    ref
  ) => {
    const [code, setCode] = useState<string[]>(new Array(length).fill(''));
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
    const generatedId = useId();
    const codeInputId = id || generatedId;
    const hasError = !!error;

    useEffect(() => {
      if (value) {
        const newCode = value.split('').slice(0, length);
        while (newCode.length < length) {
          newCode.push('');
        }
        setCode(newCode);
      }
    }, [value, length]);

    useEffect(() => {
      if (autoFocus && inputRefs.current[0]) {
        inputRefs.current[0].focus();
      }
    }, [autoFocus]);

    const handleChange = (index: number, digit: string) => {
      if (disabled) return;

      // Only allow digits
      const sanitized = digit.replaceAll(/\D/g, '');
      if (sanitized.length > 1) return;

      const newCode = [...code];
      newCode[index] = sanitized;
      setCode(newCode);

      const newValue = newCode.join('');
      onChange?.(newValue);

      // Auto-focus next input
      if (sanitized && index < length - 1) {
        inputRefs.current[index + 1]?.focus();
      }

      // Call onComplete when all digits are filled
      if (newValue.length === length && onComplete) {
        onComplete(newValue);
      }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      if (disabled) return;

      // Handle backspace
      if (e.key === 'Backspace' && !code[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }

      // Handle arrow keys
      if (e.key === 'ArrowLeft' && index > 0) {
        e.preventDefault();
        inputRefs.current[index - 1]?.focus();
      }

      if (e.key === 'ArrowRight' && index < length - 1) {
        e.preventDefault();
        inputRefs.current[index + 1]?.focus();
      }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
      if (disabled) return;

      e.preventDefault();
      const pastedData = e.clipboardData.getData('text').replaceAll(/\D/g, '').slice(0, length);
      const newCode = pastedData.split('');

      while (newCode.length < length) {
        newCode.push('');
      }

      setCode(newCode);
      onChange?.(newCode.join(''));

      // Focus last filled input or first empty
      const lastFilledIndex = pastedData.length - 1;
      if (lastFilledIndex >= 0 && lastFilledIndex < length) {
        inputRefs.current[Math.min(lastFilledIndex + 1, length - 1)]?.focus();
      }

      if (pastedData.length === length && onComplete) {
        onComplete(pastedData);
      }
    };

    const sizeClasses = {
      sm: 'h-10 w-10 text-base',
      md: 'h-12 w-12 text-lg',
      lg: 'h-14 w-14 text-xl',
    };

    const variantClasses = {
      default: cn(
        'bg-white border-2 border-mtu-gray-300',
        'focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
        'dark:bg-mtu-navy-900 dark:border-mtu-navy-700',
        hasError && 'border-red-500 focus:border-red-500 focus:ring-red-500/20',
        isSuccess && 'border-green-500 focus:border-green-500 focus:ring-green-500/20'
      ),
      filled: cn(
        'bg-mtu-gray-100 border-2 border-transparent',
        'focus:bg-white focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
        'dark:bg-mtu-navy-800',
        hasError && 'bg-red-50 border-red-500',
        isSuccess && 'bg-green-50 border-green-500'
      ),
      outline: cn(
        'bg-transparent border-2 border-mtu-navy-300',
        'focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
        'dark:border-mtu-navy-600',
        hasError && 'border-red-500 focus:border-red-500',
        isSuccess && 'border-green-500 focus:border-green-500'
      ),
    };

    return (
      <div className={cn('w-full space-y-3', className)}>
        {label && (
          <label
            htmlFor={codeInputId}
            className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200"
          >
            {label}
          </label>
        )}

        <div className="flex items-center justify-center gap-2">
          {code.map((digit, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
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
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                disabled={disabled}
                className={cn(
                  'text-center font-semibold rounded-xl',
                  'transition-all duration-200',
                  'focus:outline-none',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  'text-mtu-navy-900 dark:text-white',
                  'caret-mtu-turquoise-500',
                  sizeClasses[size],
                  variantClasses[variant]
                )}
                aria-label={`Digit ${index + 1}`}
                aria-invalid={hasError || undefined}
              />
            </motion.div>
          ))}
        </div>

        {hasError && (
          <p className="text-sm text-red-500 flex items-center justify-center gap-1.5" role="alert">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {error}
          </p>
        )}

        {isSuccess && !hasError && (
          <p className="text-sm text-green-600 flex items-center justify-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            Kod doğrulandı
          </p>
        )}

        {!hasError && !isSuccess && hint && (
          <p className="text-sm text-center text-mtu-gray-500 dark:text-mtu-gray-400">{hint}</p>
        )}
      </div>
    );
  }
);

CodeInput.displayName = 'CodeInput';
