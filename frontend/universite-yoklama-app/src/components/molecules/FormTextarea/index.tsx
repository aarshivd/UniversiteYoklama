import { forwardRef, useState, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Textarea } from '@/components/atoms/Textarea';
import type { TextareaProps } from '@/components/atoms/Textarea';

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export interface FormTextareaProps extends Omit<TextareaProps, 'id'> {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  tooltip?: string;
  showCharCount?: boolean;
  className?: string;
  id?: string;
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export const FormTextarea = forwardRef<HTMLTextAreaElement, FormTextareaProps>(
  (
    {
      label,
      error,
      hint,
      required = false,
      tooltip,
      showCharCount = false,
      className,
      id,
      maxLength,
      value,
      ...textareaProps
    },
    ref
  ) => {
    const [showTooltip, setShowTooltip] = useState(false);
    const generatedId = useId();
    const fieldId = id || generatedId;
    const hasError = !!error;

    const currentLength = typeof value === 'string' ? value.length : 0;

    return (
      <div className={cn('w-full space-y-1.5', className)}>
        {/* Label with optional tooltip and required indicator */}
        {label && (
          <div className="flex items-center justify-between">
            <label
              htmlFor={fieldId}
              className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200"
            >
              {label}
              {required && (
                <span className="text-red-500 ml-1" aria-label="required">
                  *
                </span>
              )}
            </label>

            {/* Tooltip */}
            {tooltip && (
              <div className="relative">
                <button
                  type="button"
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                  onFocus={() => setShowTooltip(true)}
                  onBlur={() => setShowTooltip(false)}
                  className="text-mtu-gray-400 hover:text-mtu-turquoise-500 transition-colors"
                  aria-label="Daha fazla bilgi"
                >
                  <HelpCircle className="h-4 w-4" />
                </button>

                <AnimatePresence>
                  {showTooltip && (
                    <motion.div
                      initial={{ opacity: 0, y: -5, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -5, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className={cn(
                        'absolute right-0 top-full mt-2 z-50',
                        'w-64 p-3 rounded-lg',
                        'bg-mtu-navy-900 text-white text-xs',
                        'shadow-lg border border-mtu-navy-700',
                        'pointer-events-none'
                      )}
                      role="tooltip"
                    >
                      <div className="absolute -top-1 right-4 w-2 h-2 bg-mtu-navy-900 border-l border-t border-mtu-navy-700 transform rotate-45" />
                      {tooltip}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}

        {/* Textarea Field */}
        <Textarea
          ref={ref}
          id={fieldId}
          error={error}
          maxLength={maxLength}
          value={value}
          {...textareaProps}
        />

        {/* Character Count, Error and Hint Messages */}
        <div className="flex items-start justify-between gap-2">
          <AnimatePresence mode="wait">
            {hasError && (
              <motion.p
                key="error"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="text-sm text-red-500 flex items-center gap-1.5 flex-1"
                role="alert"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {error}
              </motion.p>
            )}

            {!hasError && hint && (
              <motion.p
                key="hint"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 flex-1"
              >
                {hint}
              </motion.p>
            )}
          </AnimatePresence>

          {/* Character Counter */}
          {showCharCount && maxLength && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={cn(
                'text-xs font-medium shrink-0',
                currentLength > maxLength * 0.9
                  ? 'text-red-500'
                  : 'text-mtu-gray-400'
              )}
            >
              {currentLength} / {maxLength}
            </motion.span>
          )}
        </div>
      </div>
    );
  }
);

FormTextarea.displayName = 'FormTextarea';
