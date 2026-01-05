import { forwardRef, useId } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { cn } from '@/utils/cn';

interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  description?: string;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, error, className, id, checked, ...props }, ref) => {
    const generatedId = useId();
    const checkboxId = id || generatedId;

    return (
      <div className={cn('flex items-start gap-3', className)}>
        <div className="relative flex items-center justify-center">
          <input
            ref={ref}
            type="checkbox"
            id={checkboxId}
            checked={checked}
            className="peer sr-only"
            {...props}
          />
          <div
            className={cn(
              'h-5 w-5 rounded-md border-2 transition-all duration-200',
              'flex items-center justify-center cursor-pointer',
              'border-mtu-gray-300 bg-white',
              'peer-hover:border-mtu-turquoise-400',
              'peer-focus-visible:ring-2 peer-focus-visible:ring-mtu-turquoise-500/20 peer-focus-visible:ring-offset-2',
              'peer-checked:bg-mtu-turquoise-500 peer-checked:border-mtu-turquoise-500',
              'peer-disabled:opacity-50 peer-disabled:cursor-not-allowed',
              'dark:border-mtu-navy-600 dark:bg-mtu-navy-800',
              'dark:peer-checked:bg-mtu-turquoise-500 dark:peer-checked:border-mtu-turquoise-500',
              error && 'border-red-500'
            )}
          >
            <motion.div
              initial={false}
              animate={{ scale: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            >
              <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
            </motion.div>
          </div>
        </div>

        {(label || description) && (
          <div className="flex flex-col">
            {label && (
              <label
                htmlFor={checkboxId}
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
            {error && (
              <span className="text-sm text-red-500 mt-1">{error}</span>
            )}
          </div>
        )}
      </div>
    );
  }
);

Checkbox.displayName = 'Checkbox';
