import { forwardRef, useState, useId } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

const textareaVariants = cva(
  [
    'w-full rounded-xl border',
    'px-4 py-3',
    'text-sm font-medium',
    'transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-offset-0',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    'placeholder:font-normal',
    'resize-none',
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
        ].join(' '),
        filled: [
          'bg-mtu-gray-100 border-transparent',
          'text-mtu-navy-900 placeholder:text-mtu-gray-500',
          'hover:bg-mtu-gray-200',
          'focus:bg-white focus:border-mtu-turquoise-500 focus:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-800 dark:text-white',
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
        ].join(' '),
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof textareaVariants> {
  label?: string;
  error?: string;
  hint?: string;
  showCharCount?: boolean;
  maxLength?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      variant,
      label,
      error,
      hint,
      showCharCount = false,
      maxLength,
      className,
      id,
      value,
      onChange,
      rows = 4,
      ...props
    },
    ref
  ) => {
    const [charCount, setCharCount] = useState(
      typeof value === 'string' ? value.length : 0
    );
    const generatedId = useId();
    const textareaId = id || generatedId;
    const hasError = !!error;

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setCharCount(e.target.value.length);
      onChange?.(e);
    };

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200"
          >
            {label}
          </label>
        )}

        <div className="relative">
          <textarea
            ref={ref}
            id={textareaId}
            rows={rows}
            maxLength={maxLength}
            value={value}
            onChange={handleChange}
            className={cn(
              textareaVariants({ variant: hasError ? 'error' : variant }),
              showCharCount && maxLength && 'pb-8',
              className
            )}
            {...(hasError && { 'aria-invalid': 'true' })}
            aria-describedby={
              hasError ? `${textareaId}-error` : hint ? `${textareaId}-hint` : undefined
            }
            {...props}
          />

          {showCharCount && maxLength && (
            <div
              className={cn(
                'absolute bottom-2 right-3 text-xs',
                charCount >= maxLength
                  ? 'text-red-500'
                  : charCount >= maxLength * 0.9
                  ? 'text-amber-500'
                  : 'text-mtu-gray-400'
              )}
            >
              {charCount}/{maxLength}
            </div>
          )}
        </div>

        {hasError && (
          <p
            id={`${textareaId}-error`}
            className="text-sm text-red-500 flex items-center gap-1.5"
            role="alert"
          >
            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
            {error}
          </p>
        )}

        {!hasError && hint && (
          <p
            id={`${textareaId}-hint`}
            className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400"
          >
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
export { textareaVariants };

