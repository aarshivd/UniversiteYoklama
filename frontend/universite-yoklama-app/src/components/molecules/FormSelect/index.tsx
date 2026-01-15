'use client';

import { forwardRef, useState, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Select } from '@/components/atoms/Select';
import type { SelectProps } from '@/components/atoms/Select';

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export interface FormSelectProps extends Omit<SelectProps, 'id'> {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  tooltip?: string;
  className?: string;
  id?: string;
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export const FormSelect = forwardRef<HTMLButtonElement, FormSelectProps>(
  (
    {
      label,
      error,
      hint,
      required = false,
      tooltip,
      className,
      id,
      ...selectProps
    },
    ref
  ) => {
    const [showTooltip, setShowTooltip] = useState(false);
    const generatedId = useId();
    const fieldId = id || generatedId;
    const hasError = !!error;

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

        {/* Select Field */}
        <Select ref={ref} id={fieldId} error={error} {...selectProps} />

        {/* Error and Hint Messages */}
        <AnimatePresence mode="wait">
          {hasError && (
            <motion.p
              key="error"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="text-sm text-red-500 flex items-center gap-1.5"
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
              className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400"
            >
              {hint}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

FormSelect.displayName = 'FormSelect';
