'use client';

import { forwardRef, useState } from 'react';
import type { LabelHTMLAttributes } from 'react';
import { HelpCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
  optional?: boolean;
  tooltip?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ children, required, optional, tooltip, size = 'md', className, ...props }, ref) => {
    const [showTooltip, setShowTooltip] = useState(false);

    const sizeClasses = {
      sm: 'text-xs',
      md: 'text-sm',
      lg: 'text-base',
    };

    return (
      <label
        ref={ref}
        className={cn(
          'inline-flex items-center gap-1.5 font-medium',
          'text-mtu-navy-900 dark:text-white',
          sizeClasses[size],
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
          <div className="relative group">
            <button
              type="button"
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              onClick={(e) => {
                e.preventDefault();
                setShowTooltip(!showTooltip);
              }}
              className="text-mtu-gray-400 hover:text-mtu-turquoise-500 transition-colors"
              aria-label="Show tooltip"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <div className={cn(
              'absolute left-1/2 -translate-x-1/2 bottom-full mb-2',
              'px-3 py-2 rounded-lg',
              'bg-mtu-navy-900 text-white text-xs',
              'whitespace-nowrap z-50',
              'shadow-lg',
              'transition-all duration-200',
              showTooltip ? 'opacity-100 visible' : 'opacity-0 invisible'
            )}>
              {tooltip}
              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px">
                <div className="border-4 border-transparent border-t-mtu-navy-900" />
              </div>
            </div>
          </div>
        )}
      </label>
    );
  }
);

Label.displayName = 'Label';
