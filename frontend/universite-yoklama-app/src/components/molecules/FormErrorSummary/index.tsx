'use client';


import { useEffect, useRef } from 'react';
import type { FieldErrors, FieldValues } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface FormError {
  field: string;
  message: string;
  fieldLabel?: string;
}

export interface FormErrorSummaryProps {
  errors: FormError[];
  title?: string;
  onDismiss?: () => void;
  onErrorClick?: (field: string) => void;
  autoFocus?: boolean;
  variant?: 'inline' | 'floating';
  className?: string;
}

export function FormErrorSummary({
  errors,
  title = 'Lütfen aşağıdaki hataları düzeltin:',
  onDismiss,
  onErrorClick,
  autoFocus = true,
  variant = 'inline',
  className,
}: FormErrorSummaryProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-focus and scroll into view
  useEffect(() => {
  
    if (errors.length > 0 && autoFocus && containerRef.current) {
      containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      containerRef.current.focus();
    }
  }, [errors, autoFocus]);

  const handleErrorClick = (field: string) => {
  
    onErrorClick?.(field);

    // Try to focus the field
    const element = document.querySelector<HTMLElement>(`[name="${field}"], #${field}`);
    if (element instanceof HTMLElement) {
      element.focus();
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  if (errors.length === 0) return null;

  const content = (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      tabIndex={-1}
      role="alert"
      aria-live="polite"
      className={cn(
        'rounded-xl border p-4',
        'bg-red-50 border-red-200',
        'dark:bg-red-900/20 dark:border-red-800',
        'focus:outline-none focus:ring-2 focus:ring-red-500/20',
        variant === 'floating' && 'shadow-xl',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="shrink-0 mt-0.5">
          <AlertTriangle className="w-5 h-5 text-red-500" />
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-red-800 dark:text-red-200 mb-2">
            {title}
          </h3>

          {/* Error List */}
          <ul className="space-y-1.5">
            {errors.map((error, index) => (
              <li key={`${error.field}-${index}`}>
                <button
                  type="button"
                  onClick={() => handleErrorClick(error.field)}
                  className={cn(
                    'flex items-center gap-2 text-left w-full',
                    'text-sm text-red-700 dark:text-red-300',
                    'hover:text-red-900 dark:hover:text-red-100',
                    'transition-colors duration-150'
                  )}
                >
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {error.fieldLabel && (
                      <strong className="font-medium">{error.fieldLabel}: </strong>
                    )}
                    {error.message}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Dismiss Button */}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="shrink-0 p-1 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
            aria-label="Hataları kapat"
            title="Hataları kapat"
          >
            <X className="w-4 h-4 text-red-500" />
          </button>
        )}
      </div>
    </motion.div>
  );

  if (variant === 'floating') {
    return (
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg px-4">
        {content}
      </div>
    );
  }

  return <AnimatePresence>{content}</AnimatePresence>;
}

// Helper hook to convert React Hook Form errors to FormError[]
export function useFormErrors<T extends FieldValues>(
  errors: FieldErrors<T>,
  fieldLabels?: Record<keyof T, string>
): FormError[] {
  return Object.entries(errors)
    .filter(([_, error]) => error?.message)
    .map(([field, error]) => ({
      field,
      message: (error as { message?: string })?.message || 'Hatalı değer',
      fieldLabel: fieldLabels?.[field as keyof T],
    }));
}
