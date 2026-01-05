import { forwardRef, useState, useId } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SliderProps {
  value?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  showValue?: boolean;
  showMarks?: boolean;
  marks?: { value: number; label: string }[];
  valueSuffix?: string;
  valueFormatter?: (value: number) => string;
  variant?: 'default' | 'turquoise' | 'orange' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  id?: string;
}

export const Slider = forwardRef<HTMLInputElement, SliderProps>(
  (
    {
      value = 30,
      onChange,
      min = 0,
      max = 100,
      step = 1,
      label,
      error,
      hint,
      disabled = false,
      showValue = true,
      showMarks = false,
      marks,
      valueSuffix = '',
      valueFormatter,
      variant = 'default',
      size = 'md',
      className,
      id,
    },
    ref
  ) => {
    const [isDragging, setIsDragging] = useState(false);
    const generatedId = useId();
    const sliderId = id || generatedId;
    const hasError = !!error;

    const percentage = ((value - min) / (max - min)) * 100;

    const formatValue = (val: number): string => {
      if (valueFormatter) return valueFormatter(val);
      return `${val}${valueSuffix}`;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(Number(e.target.value));
    };

    const variantColors = {
      default: {
        track: 'bg-mtu-turquoise-500',
        thumb: 'bg-mtu-turquoise-500 border-white ring-mtu-turquoise-500/20',
        value: 'bg-mtu-turquoise-500 text-white',
      },
      turquoise: {
        track: 'bg-mtu-turquoise-500',
        thumb: 'bg-mtu-turquoise-500 border-white ring-mtu-turquoise-500/20',
        value: 'bg-mtu-turquoise-500 text-white',
      },
      orange: {
        track: 'bg-mtu-orange-500',
        thumb: 'bg-mtu-orange-500 border-white ring-mtu-orange-500/20',
        value: 'bg-mtu-orange-500 text-white',
      },
      gold: {
        track: 'bg-mtu-gold-500',
        thumb: 'bg-mtu-gold-500 border-white ring-mtu-gold-500/20',
        value: 'bg-mtu-gold-500 text-mtu-navy-900',
      },
    };

    const sizeClasses = {
      sm: {
        track: 'h-1.5',
        thumb: 'w-3 h-3',
      },
      md: {
        track: 'h-2',
        thumb: 'w-4 h-4',
      },
      lg: {
        track: 'h-2.5',
        thumb: 'w-5 h-5',
      },
    };

    const colors = variantColors[variant];
    const sizes = sizeClasses[size];

    return (
      <div className={cn('w-full space-y-3', className)}>
        <div className="flex items-center justify-between">
          {label && (
            <label
              htmlFor={sliderId}
              className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200"
            >
              {label}
            </label>
          )}
          {showValue && (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: isDragging ? 1.05 : 1, opacity: 1 }}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-semibold',
                colors.value
              )}
            >
              {formatValue(value)}
            </motion.div>
          )}
        </div>

        <div className="relative pt-2 pb-2">
          {/* Track Background */}
          <div
            className={cn(
              'absolute w-full rounded-full bg-mtu-gray-200 dark:bg-mtu-navy-700',
              sizes.track
            )}
          />

          {/* Active Track */}
          <motion.div
            className={cn(
              'absolute rounded-full',
              colors.track,
              sizes.track
            )}
            initial={false}
            animate={{ width: `${percentage}%` }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          />

          {/* Slider Input */}
          <input
            ref={ref}
            id={sliderId}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={handleChange}
            onMouseDown={() => setIsDragging(true)}
            onMouseUp={() => setIsDragging(false)}
            onTouchStart={() => setIsDragging(true)}
            onTouchEnd={() => setIsDragging(false)}
            disabled={disabled}
            className={cn(
              'slider-input',
              'absolute w-full h-full opacity-0 cursor-pointer',
              'disabled:cursor-not-allowed'
            )}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={value}
            aria-invalid={hasError || undefined}
          />

          {/* Thumb */}
          <motion.div
            className={cn(
              'absolute rounded-full border-2 shadow-lg',
              'pointer-events-none',
              colors.thumb,
              sizes.thumb
            )}
            style={{
              left: `calc(${percentage}% - ${sizes.thumb === 'w-5 h-5' ? '10px' : sizes.thumb === 'w-4 h-4' ? '8px' : '6px'})`,
              top: '50%',
              transform: 'translateY(-50%)',
            }}
            initial={false}
            animate={{
              scale: isDragging ? 1.3 : 1,
            }}
            whileHover={{ scale: 1.15 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
          >
            {isDragging && (
              <motion.div
                className={cn('absolute inset-0 rounded-full ring-4', colors.thumb)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            )}
          </motion.div>

          {/* Marks */}
          {showMarks && marks && (
            <div className="absolute w-full top-full mt-2 flex justify-between px-1">
              {marks.map((mark) => (
                <button
                  key={mark.value}
                  type="button"
                  onClick={() => !disabled && onChange?.(mark.value)}
                  className={cn(
                    'text-xs transition-colors',
                    value === mark.value
                      ? 'text-mtu-turquoise-600 font-semibold'
                      : 'text-mtu-gray-500 hover:text-mtu-navy-700',
                    disabled && 'cursor-not-allowed opacity-50'
                  )}
                >
                  {mark.label}
                </button>
              ))}
            </div>
          )}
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

Slider.displayName = 'Slider';
