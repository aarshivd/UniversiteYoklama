import { forwardRef, useState, useId } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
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
          'bg-white border-mtu-gray-300',
          'text-mtu-navy-900 placeholder:text-mtu-gray-400',
          'hover:border-mtu-gray-400',
          'focus:border-mtu-turquoise-500 focus:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-900 dark:border-mtu-navy-700',
          'dark:text-white dark:placeholder:text-mtu-gray-500',
          'dark:hover:border-mtu-navy-600',
          'dark:focus:border-mtu-turquoise-500',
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
          'glass border-white/20',
          'text-white placeholder:text-white/60',
          'focus:border-mtu-turquoise-400 focus:ring-mtu-turquoise-400/20',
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
    },
    defaultVariants: {
      variant: 'default',
      inputSize: 'md',
    },
  }
);

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  showSuccessIcon?: boolean;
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
      type = 'text',
      className,
      id,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const generatedId = useId();
    const inputId = id || generatedId;

    const isPassword = type === 'password';
    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;
    const hasError = !!error;
    const hasSuccess = showSuccessIcon && !hasError;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200"
          >
            {label}
          </label>
        )}

        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-mtu-gray-400">
              {leftIcon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            type={inputType}
            className={cn(
              inputVariants({
                variant: hasError ? 'error' : hasSuccess ? 'success' : variant,
                inputSize
              }),
              leftIcon && 'pl-10',
              (rightIcon || isPassword || hasError || hasSuccess) && 'pr-10',
              className
            )}
            aria-invalid={hasError}
            aria-describedby={
              hasError ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
            }
            {...props}
          />

          {/* Right side icons */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {hasError && (
              <AlertCircle className="h-4 w-4 text-red-500" />
            )}
            {hasSuccess && (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            )}
            {isPassword && (
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-mtu-gray-400 hover:text-mtu-turquoise-500 transition-colors p-1"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            )}
            {!isPassword && !hasError && !hasSuccess && rightIcon}
          </div>
        </div>

        {/* Error message */}
        {hasError && (
          <p
            id={`${inputId}-error`}
            className="text-sm text-red-600 dark:text-red-400 flex items-center gap-1.5"
            role="alert"
          >
            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
            {error}
          </p>
        )}

        {/* Hint message */}
        {!hasError && hint && (
          <p
            id={`${inputId}-hint`}
            className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400"
          >
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
export { inputVariants };
