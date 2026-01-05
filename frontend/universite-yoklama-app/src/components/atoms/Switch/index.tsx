import { forwardRef, useId } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';

interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeConfig = {
  sm: {
    track: 'h-5 w-9',
    thumb: 'h-4 w-4',
    translate: 'translate-x-4',
  },
  md: {
    track: 'h-6 w-11',
    thumb: 'h-5 w-5',
    translate: 'translate-x-5',
  },
  lg: {
    track: 'h-7 w-14',
    thumb: 'h-6 w-6',
    translate: 'translate-x-7',
  },
};

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  ({ label, description, size = 'md', className, id, checked, ...props }, ref) => {
    const generatedId = useId();
    const switchId = id || generatedId;
    const config = sizeConfig[size];

    return (
      <div className={cn('flex items-center gap-3', className)}>
        <div className="relative">
          <input
            ref={ref}
            type="checkbox"
            id={switchId}
            checked={checked}
            className="peer sr-only"
            role="switch"
            aria-checked={!!checked}
            {...props}
          />
          <div
            className={cn(
              'rounded-full transition-colors duration-200 cursor-pointer',
              'bg-mtu-gray-300 peer-checked:bg-mtu-turquoise-500',
              'peer-focus-visible:ring-2 peer-focus-visible:ring-mtu-turquoise-500/20 peer-focus-visible:ring-offset-2',
              'peer-disabled:opacity-50 peer-disabled:cursor-not-allowed',
              'dark:bg-mtu-navy-700 dark:peer-checked:bg-mtu-turquoise-500',
              config.track
            )}
          >
            <motion.div
              className={cn(
                'rounded-full bg-white shadow-md',
                'absolute top-0.5 left-0.5',
                config.thumb
              )}
              animate={{
                x: checked ? parseInt(config.translate.replace('translate-x-', '')) * 4 : 0,
              }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            />
          </div>
        </div>

        {(label || description) && (
          <div className="flex flex-col">
            {label && (
              <label
                htmlFor={switchId}
                className="text-sm font-medium text-mtu-navy-900 dark:text-white cursor-pointer"
              >
                {label}
              </label>
            )}
            {description && (
              <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                {description}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }
);

Switch.displayName = 'Switch';
