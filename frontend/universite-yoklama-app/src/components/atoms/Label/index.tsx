'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// LABEL COMPONENT
// Form field label with accessibility features
// ═══════════════════════════════════════════════════════════════════════════════

import { forwardRef } from 'react';
import type { LabelHTMLAttributes } from 'react';
import { HelpCircle } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/atoms/Tooltip';

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  /** Mark field as required (shows asterisk) */
  required?: boolean;
  /** Mark field as optional (shows text) */
  optional?: boolean;
  /** Tooltip text for help icon */
  tooltip?: string;
  /** Label size */
  size?: 'sm' | 'md' | 'lg';
  /** Enable floating label style */
  floating?: boolean;
  /** Active state for floating label */
  active?: boolean;
  /** Error state */
  error?: boolean;
}

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ children, required, optional, tooltip, size = 'md', floating, active, error, className, ...props }, ref) => {
    const sizeClasses = {
      sm: 'text-xs',
      md: 'text-sm',
      lg: 'text-base',
    };

    return (
      <label
        ref={ref}
        className={cn(
          'inline-flex items-center gap-1.5 font-medium transition-all duration-200',
          'text-mtu-navy-900 dark:text-white',
          sizeClasses[size],
          floating && [
            'absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none origin-left',
            'text-mtu-gray-400 dark:text-mtu-gray-500',
            (active || error) && [
              '-translate-y-[2.4rem] scale-90',
              'text-mtu-turquoise-600 dark:text-mtu-turquoise-400 font-semibold'
            ],
            error && 'text-red-500 dark:text-red-400'
          ],
          className
        )}
        {...props}
      >
        {children}

        {required && (
          <span className="text-red-500" aria-label="required">
            *
          </span>
        )}

        {optional && (
          <span className="text-xs text-mtu-gray-400 font-normal">
            (Opsiyonel)
          </span>
        )}

        {tooltip && (
          <Tooltip content={tooltip} position="top" size="sm" trigger="hover">
            <button
              type="button"
              className="text-mtu-gray-400 hover:text-mtu-turquoise-500 transition-colors pointer-events-auto"
              aria-label="Yardım bilgisi"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </Tooltip>
        )}
      </label>
    );
  }
);

Label.displayName = 'Label';
