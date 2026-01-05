import { forwardRef, useState, useRef, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
  description?: string;
  icon?: React.ReactNode;
}

export interface SelectProps {
  options: SelectOption[];
  value?: string | number;
  onChange?: (value: string | number) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  variant?: 'default' | 'filled' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  id?: string;
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      options,
      value,
      onChange,
      placeholder = 'Seçiniz...',
      label,
      error,
      hint,
      disabled = false,
      variant = 'default',
      size = 'md',
      className,
      id,
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const generatedId = useId();
    const selectId = id || generatedId;

    const selectedOption = options.find((opt) => opt.value === value);
    const hasError = !!error;

    const handleSelect = (option: SelectOption) => {
      if (!option.disabled) {
        onChange?.(option.value);
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(!isOpen);
      }
    };

    const sizeClasses = {
      sm: 'h-9 text-xs px-3',
      md: 'h-10 text-sm px-4',
      lg: 'h-11 text-base px-4',
    };

    const variantClasses = {
      default: cn(
        'bg-white border-mtu-gray-300',
        'hover:border-mtu-gray-400',
        'focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
        'dark:bg-mtu-navy-900 dark:border-mtu-navy-700',
        hasError && 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
      ),
      filled: cn(
        'bg-mtu-gray-100 border-transparent',
        'hover:bg-mtu-gray-200',
        'focus:bg-white focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
        'dark:bg-mtu-navy-800',
        hasError && 'bg-red-50 focus:border-red-500 focus:ring-red-500/20'
      ),
      glass: cn(
        'glass border-white/20',
        'focus:border-mtu-turquoise-400 focus:ring-2 focus:ring-mtu-turquoise-400/20',
        hasError && 'border-red-500/50'
      ),
    };

    return (
      <div className={cn('w-full space-y-1.5', className)} ref={containerRef}>
        {label && (
          <label
            htmlFor={selectId}
            className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200"
          >
            {label}
          </label>
        )}

        <div className="relative">
          <button
            ref={ref}
            id={selectId}
            type="button"
            disabled={disabled}
            onClick={() => setIsOpen(!isOpen)}
            onKeyDown={handleKeyDown}
            className={cn(
              'w-full rounded-xl border',
              'flex items-center justify-between gap-2',
              'transition-all duration-200',
              'focus:outline-none',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              sizeClasses[size],
              variantClasses[variant],
              variant === 'glass' ? 'text-white' : 'text-mtu-navy-900 dark:text-white'
            )}
            aria-expanded={isOpen ? 'true' : 'false'}
            aria-haspopup="listbox"
          >
            <span className={cn(!selectedOption && 'text-mtu-gray-400')}>
              {selectedOption ? (
                <span className="flex items-center gap-2">
                  {selectedOption.icon}
                  {selectedOption.label}
                </span>
              ) : (
                placeholder
              )}
            </span>
            <ChevronDown
              className={cn(
                'h-4 w-4 text-mtu-gray-400 transition-transform duration-200',
                isOpen && 'rotate-180'
              )}
            />
          </button>

          <AnimatePresence>
            {isOpen && (
              <>
                {/* Backdrop */}
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsOpen(false)}
                />

                {/* Dropdown */}
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className={cn(
                    'absolute z-50 w-full mt-1',
                    'bg-white dark:bg-mtu-navy-900',
                    'border border-mtu-gray-200 dark:border-mtu-navy-700',
                    'rounded-xl shadow-xl',
                    'overflow-hidden',
                    'max-h-60 overflow-y-auto'
                  )}
                  role="listbox"
                >
                  {options.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      disabled={option.disabled}
                      onClick={() => handleSelect(option)}
                      className={cn(
                        'w-full px-4 py-2.5 text-left',
                        'flex items-center justify-between gap-2',
                        'transition-colors duration-150',
                        'text-mtu-navy-900 dark:text-white',
                        option.disabled
                          ? 'opacity-50 cursor-not-allowed'
                          : 'hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-navy-800',
                        option.value === value && 'bg-mtu-turquoise-50 dark:bg-mtu-navy-800'
                      )}
                      role="option"
                      aria-selected={option.value === value}
                    >
                      <div className="flex items-center gap-2">
                        {option.icon}
                        <div>
                          <div className="text-sm font-medium">{option.label}</div>
                          {option.description && (
                            <div className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                              {option.description}
                            </div>
                          )}
                        </div>
                      </div>
                      {option.value === value && (
                        <Check className="h-4 w-4 text-mtu-turquoise-500" />
                      )}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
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

Select.displayName = 'Select';
