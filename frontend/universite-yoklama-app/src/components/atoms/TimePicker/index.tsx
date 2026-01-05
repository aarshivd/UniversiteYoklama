import { forwardRef, useState, useRef, useId, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface TimePickerProps {
  value?: string; // "HH:mm" format
  onChange?: (time: string) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  minTime?: string;
  maxTime?: string;
  step?: number; // minutes
  variant?: 'default' | 'filled' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  id?: string;
}

export const TimePicker = forwardRef<HTMLButtonElement, TimePickerProps>(
  (
    {
      value,
      onChange,
      placeholder = 'Saat seçin',
      label,
      error,
      hint,
      disabled = false,
      minTime = '00:00',
      maxTime = '23:59',
      step = 30,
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
    const pickerId = id || generatedId;
    const hasError = !!error;

    // Generate time slots
    const timeSlots = useMemo(() => {
      const slots: string[] = [];
      const [minHour = 0, minMin = 0] = minTime.split(':').map(Number);
      const [maxHour = 23, maxMin = 59] = maxTime.split(':').map(Number);
      const minMinutes = minHour * 60 + minMin;
      const maxMinutes = maxHour * 60 + maxMin;

      for (let minutes = minMinutes; minutes <= maxMinutes; minutes += step) {
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        slots.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
      }

      return slots;
    }, [minTime, maxTime, step]);

    const handleSelect = (time: string) => {
      onChange?.(time);
      setIsOpen(false);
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
        hasError && 'border-red-500'
      ),
      filled: cn(
        'bg-mtu-gray-100 border-transparent',
        'hover:bg-mtu-gray-200',
        'dark:bg-mtu-navy-800',
        hasError && 'bg-red-50'
      ),
      glass: cn('glass border-white/20', hasError && 'border-red-500/50'),
    };

    return (
      <div className={cn('w-full space-y-1.5', className)} ref={containerRef}>
        {label && (
          <label htmlFor={pickerId} className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200">
            {label}
          </label>
        )}

        <div className="relative">
          <button
            ref={ref}
            type="button"
            disabled={disabled}
            onClick={() => setIsOpen(!isOpen)}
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
          >
            <span className={cn(!value && 'text-mtu-gray-400')}>
              {value || placeholder}
            </span>
            <Clock className="h-4 w-4 text-mtu-gray-400" />
          </button>

          <AnimatePresence>
            {isOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsOpen(false)}
                />

                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className={cn(
                    'absolute z-50 mt-1 w-full',
                    'bg-white dark:bg-mtu-navy-900',
                    'border border-mtu-gray-200 dark:border-mtu-navy-700',
                    'rounded-xl shadow-xl',
                    'max-h-60 overflow-y-auto'
                  )}
                >
                  <div className="p-1">
                    {timeSlots.map((time) => (
                      <button
                        key={time}
                        type="button"
                        onClick={() => handleSelect(time)}
                        className={cn(
                          'w-full px-4 py-2 text-left rounded-lg',
                          'text-sm font-medium',
                          'transition-colors duration-150',
                          value === time
                            ? 'bg-mtu-turquoise-500 text-white'
                            : 'text-mtu-navy-900 dark:text-white hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-navy-800'
                        )}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {hasError && (
          <p className="text-sm text-red-500 flex items-center gap-1.5" role="alert">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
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

TimePicker.displayName = 'TimePicker';
