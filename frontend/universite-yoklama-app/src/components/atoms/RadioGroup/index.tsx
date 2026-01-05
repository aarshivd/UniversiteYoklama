import { forwardRef, useId } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface RadioOption {
  value: string | number;
  label: string;
  description?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface RadioGroupProps {
  options: RadioOption[];
  value?: string | number;
  onChange?: (value: string | number) => void;
  name?: string;
  label?: string;
  error?: string;
  hint?: string;
  orientation?: 'horizontal' | 'vertical';
  variant?: 'default' | 'cards' | 'buttons';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(
  (
    {
      options,
      value,
      onChange,
      name,
      label,
      error,
      hint,
      orientation = 'vertical',
      variant = 'default',
      size = 'md',
      className,
    },
    ref
  ) => {
    const generatedId = useId();
    const groupName = name || generatedId;
    const hasError = !!error;

    const sizeClasses = {
      sm: 'text-xs',
      md: 'text-sm',
      lg: 'text-base',
    };

    const renderDefault = (option: RadioOption) => (
      <label
        key={option.value}
        className={cn(
          'flex items-start gap-3 cursor-pointer',
          option.disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <div className="relative flex items-center justify-center mt-0.5">
          <input
            type="radio"
            name={groupName}
            value={option.value}
            checked={value === option.value}
            onChange={() => !option.disabled && onChange?.(option.value)}
            disabled={option.disabled}
            className="peer sr-only"
          />
          <div
            className={cn(
              'w-5 h-5 rounded-full border-2 transition-all duration-200',
              'border-mtu-gray-300 bg-white',
              'peer-hover:border-mtu-turquoise-400',
              'peer-focus-visible:ring-2 peer-focus-visible:ring-mtu-turquoise-500/20',
              'peer-checked:border-mtu-turquoise-500',
              'peer-disabled:opacity-50',
              'dark:border-mtu-navy-600 dark:bg-mtu-navy-800',
              hasError && 'border-red-500'
            )}
          >
            <motion.div
              initial={false}
              animate={{
                scale: value === option.value ? 1 : 0,
                opacity: value === option.value ? 1 : 0,
              }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className="absolute inset-0 m-auto w-2.5 h-2.5 rounded-full bg-mtu-turquoise-500"
            />
          </div>
        </div>
        <div className="flex flex-col">
          <span
            className={cn(
              'font-medium text-mtu-navy-900 dark:text-white',
              sizeClasses[size]
            )}
          >
            {option.label}
          </span>
          {option.description && (
            <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5">
              {option.description}
            </span>
          )}
        </div>
      </label>
    );

    const renderCard = (option: RadioOption) => (
      <label
        key={option.value}
        className={cn(
          'relative flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer',
          'transition-all duration-200',
          value === option.value
            ? 'border-mtu-turquoise-500 bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/10'
            : 'border-mtu-gray-200 dark:border-mtu-navy-700 hover:border-mtu-gray-300',
          option.disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <input
          type="radio"
          name={groupName}
          value={option.value}
          checked={value === option.value}
          onChange={() => !option.disabled && onChange?.(option.value)}
          disabled={option.disabled}
          className="sr-only"
        />
        {option.icon && (
          <div
            className={cn(
              'flex-shrink-0 p-2 rounded-lg',
              value === option.value
                ? 'bg-mtu-turquoise-100 text-mtu-turquoise-600 dark:bg-mtu-turquoise-800 dark:text-mtu-turquoise-400'
                : 'bg-mtu-gray-100 text-mtu-gray-500 dark:bg-mtu-navy-800 dark:text-mtu-gray-400'
            )}
          >
            {option.icon}
          </div>
        )}
        <div className="flex-1">
          <div className={cn('font-medium text-mtu-navy-900 dark:text-white', sizeClasses[size])}>
            {option.label}
          </div>
          {option.description && (
            <div className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
              {option.description}
            </div>
          )}
        </div>
        <div
          className={cn(
            'w-5 h-5 rounded-full border-2 flex items-center justify-center',
            'transition-all duration-200',
            value === option.value
              ? 'border-mtu-turquoise-500 bg-white dark:bg-mtu-navy-900'
              : 'border-mtu-gray-300 dark:border-mtu-navy-600'
          )}
        >
          <motion.div
            initial={false}
            animate={{
              scale: value === option.value ? 1 : 0,
              opacity: value === option.value ? 1 : 0,
            }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="w-2.5 h-2.5 rounded-full bg-mtu-turquoise-500"
          />
        </div>
      </label>
    );

    const renderButton = (option: RadioOption) => (
      <label
        key={option.value}
        className={cn(
          'relative inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl cursor-pointer',
          'font-medium border-2 transition-all duration-200',
          'focus-within:ring-2 focus-within:ring-mtu-turquoise-500/20',
          value === option.value
            ? 'border-mtu-turquoise-500 bg-mtu-turquoise-500 text-white'
            : 'border-mtu-gray-300 dark:border-mtu-navy-700 bg-white dark:bg-mtu-navy-900 text-mtu-navy-700 dark:text-white hover:border-mtu-turquoise-400',
          option.disabled && 'opacity-50 cursor-not-allowed',
          sizeClasses[size]
        )}
      >
        <input
          type="radio"
          name={groupName}
          value={option.value}
          checked={value === option.value}
          onChange={() => !option.disabled && onChange?.(option.value)}
          disabled={option.disabled}
          className="sr-only"
        />
        {option.icon}
        {option.label}
      </label>
    );

    return (
      <div className={cn('w-full space-y-2', className)} ref={ref}>
        {label && (
          <label className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200">
            {label}
          </label>
        )}

        <div
          className={cn(
            'flex',
            orientation === 'horizontal' ? 'flex-row flex-wrap gap-3' : 'flex-col gap-3'
          )}
          role="radiogroup"
        >
          {options.map((option) => {
            if (variant === 'cards') return renderCard(option);
            if (variant === 'buttons') return renderButton(option);
            return renderDefault(option);
          })}
        </div>

        {hasError && (
          <p className="text-sm text-red-500 flex items-center gap-1.5" role="alert">
            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
            {error}
          </p>
        )}

        {!hasError && hint && (
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{hint}</p>
        )}
      </div>
    );
  }
);

RadioGroup.displayName = 'RadioGroup';
