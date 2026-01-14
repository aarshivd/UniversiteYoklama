'use client';

import React, { useId, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { AlertCircle, Info } from 'lucide-react';
import cn from 'classnames';

import { Input } from '../../atoms/Input';
import { Textarea } from '../../atoms/Textarea';
import { Label } from '../../atoms/Label';
import { Tooltip } from '../../atoms/Tooltip';
import { Icon } from '../../atoms/Icon';

const formFieldVariants = cva('w-full', {
  variants: {
    variant: {
      default: '',
      glass: 'backdrop-blur-md bg-white/10 dark:bg-black/20 border border-white/20 dark:border-white/10 rounded-xl p-1',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export interface FormFieldProps extends VariantProps<typeof formFieldVariants> {
  label?: string;
  helperText?: string;
  error?: string | null;
  required?: boolean;
  tooltip?: string;
  children: React.ReactElement;
  className?: string;
  id?: string;
}

export const FormField = forwardRef<HTMLDivElement, FormFieldProps>(
  (
    {
      label,
      helperText,
      error = null,
      required = false,
      tooltip,
      children,
      className,
      id,
      variant,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const fieldId = id ?? `form-field-${generatedId}`;
    const errorId = `${fieldId}-error`;
    const helperId = `${fieldId}-helper`;

    // Clone child element with form field props
    const childWithProps = React.isValidElement(children)
      ? React.cloneElement(children as React.ReactElement, {
          id: fieldId,
          'aria-invalid': error ? 'true' : undefined,
          'aria-describedby': error ? errorId : helperText ? helperId : undefined,
          'aria-required': required,
          ...(error && { 'aria-invalid': 'true' }),
        })
      : children;

    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        className={cn(formFieldVariants({ variant, className }))}
        {...props}
      >
        <div className="flex flex-col gap-2">
          {label && (
            <div className="flex items-center gap-2">
              <Label htmlFor={fieldId} className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {label}
                {required && (
                  <span aria-label="required" className="text-gold-500 ml-1">
                    *
                  </span>
                )}
              </Label>
              {tooltip && (
                <Tooltip content={tooltip}>
                  <button
                    type="button"
                    aria-label="More information"
                    className="text-turquoise-500 hover:text-turquoise-600 focus:outline-none focus:ring-2 focus:ring-turquoise-500 rounded"
                  >
                    <Icon icon={Info} size="sm" />
                  </button>
                </Tooltip>
              )}
            </div>
          )}

          <div className="relative">
            {variant === 'glass' ? (
              <div className="backdrop-blur-md bg-white/10 dark:bg-black/20 border border-white/20 dark:border-white/10 rounded-lg">
                {childWithProps}
              </div>
            ) : (
              childWithProps
            )}
          </div>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                id={errorId}
                role="alert"
                aria-live="polite"
                className="flex items-center gap-2 text-sm text-red-500 dark:text-red-400"
              >
                <Icon icon={AlertCircle} size="sm" />
                <span>{error}</span>
              </motion.div>
            )}

            {helperText && !error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                id={helperId}
                className="text-sm text-gray-500 dark:text-gray-400"
              >
                {helperText}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    );
  }
);

FormField.displayName = 'FormField';

export default FormField;
