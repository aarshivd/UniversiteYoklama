'use client';

import React, { forwardRef, useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva } from 'class-variance-authority';
import { AlertCircle, GripVertical, Minus, Plus } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface RangeSliderProps {
  min?: number;
  max?: number;
  step?: number;
  value?: [number, number];
  onChange?: (value: [number, number]) => void;
  label?: string;
  error?: string;
  hint?: string;
  valueFormatter?: (value: number) => string;
  valueSuffix?: string;
  showValue?: boolean;
  showTooltips?: boolean;
  disabled?: boolean;
  variant?: 'default' | 'glass' | 'gradient';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  id?: string;
}

const trackVariants = cva(
  'absolute top-1/2 -translate-y-1/2 w-full rounded-full transition-all duration-300',
  {
    variants: {
      variant: {
        default: 'bg-mtu-gray-200 dark:bg-mtu-navy-700',
        glass: 'backdrop-blur-md bg-white/20 dark:bg-white/10 border border-white/10',
        gradient: 'bg-gradient-to-r from-mtu-gray-200 to-mtu-gray-300 dark:from-mtu-navy-700 dark:to-mtu-navy-600',
      },
      size: {
        sm: 'h-1.5',
        md: 'h-2',
        lg: 'h-3',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

const fillVariants = cva(
  'absolute top-1/2 -translate-y-1/2 rounded-full transition-all duration-300',
  {
    variants: {
      variant: {
        default: 'bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600',
        glass: 'bg-gradient-to-r from-mtu-turquoise-400/80 to-mtu-turquoise-600/80 backdrop-blur-sm',
        gradient: 'bg-gradient-to-r from-mtu-turquoise-500 via-mtu-gold-500 to-mtu-orange-500',
      },
      size: {
        sm: 'h-1.5',
        md: 'h-2',
        lg: 'h-3',
      },
      glow: {
        true: '',
        false: '',
      },
    },
    compoundVariants: [
      {
        variant: 'gradient',
        glow: true,
        className: 'shadow-lg shadow-mtu-turquoise-500/30',
      },
    ],
    defaultVariants: {
      variant: 'default',
      size: 'md',
      glow: false,
    },
  }
);

const thumbVariants = cva(
  'absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full border-2 shadow-lg transition-all duration-200 flex items-center justify-center',
  {
    variants: {
      size: {
        sm: 'w-3 h-3 -top-1',
        md: 'w-4 h-4 -top-1',
        lg: 'w-5 h-5 -top-1.5',
        xl: 'w-6 h-6 -top-1.5',
      },
      color: {
        turquoise: 'bg-mtu-turquoise-500 border-white shadow-mtu-turquoise-500/30',
        navy: 'bg-mtu-navy-600 border-white shadow-mtu-navy-600/30',
        gradient: 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-gold-500 border-white',
      },
    },
    defaultVariants: {
      size: 'md',
      color: 'turquoise',
    },
  }
);

export const RangeSlider = forwardRef<HTMLDivElement, RangeSliderProps>(
  (
    {
      min = 0,
      max = 100,
      step = 1,
      value = [25, 75],
      onChange,
      label,
      error,
      hint,
      valueFormatter,
      valueSuffix = '',
      showValue = true,
      showTooltips = false,
      disabled = false,
      variant = 'default',
      size = 'md',
      className,
      id,
    },
    ref
  ) => {
    const trackRef = useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState<'min' | 'max' | null>(null);
    const [showTooltipMin, setShowTooltipMin] = useState(false);
    const [showTooltipMax, setShowTooltipMax] = useState(false);
    const [internalValue, setInternalValue] = useState<[number, number]>(value);

    // Update internal value when prop changes
    useEffect(() => {
      setInternalValue(value);
    }, [value]);

    const [minValue, maxValue] = internalValue;
    const minPercentage = ((minValue - min) / (max - min)) * 100;
    const maxPercentage = ((maxValue - min) / (max - min)) * 100;
    const hasError = !!error;

    const formatValue = (val: number): string => {
      if (valueFormatter) return valueFormatter(val);
      return `${val}${valueSuffix}`;
    };

    const updateValue = useCallback(
      (clientX: number, thumb: 'min' | 'max') => {
        if (!trackRef.current || disabled) return;

        const rect = trackRef.current.getBoundingClientRect();
        const percentage = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
        const newValue = Math.round((percentage / 100) * (max - min) / step) * step + min;

        let newRange: [number, number];
        if (thumb === 'min') {
          const clampedValue = Math.min(Math.max(min, newValue), maxValue - step);
          newRange = [clampedValue, maxValue];
        } else {
          const clampedValue = Math.max(Math.min(max, newValue), minValue + step);
          newRange = [minValue, clampedValue];
        }

        setInternalValue(newRange);
        onChange?.(newRange);
      },
      [min, max, step, minValue, maxValue, onChange, disabled]
    );

    const handleMouseDown = (thumb: 'min' | 'max') => (e: React.MouseEvent) => {
      if (disabled) return;
      e.preventDefault();
      setIsDragging(thumb);

      const handleMouseMove = (e: MouseEvent) => {
        updateValue(e.clientX, thumb);
      };

      const handleMouseUp = () => {
        setIsDragging(null);
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    };

    const handleTouchStart = (thumb: 'min' | 'max') => (_e: React.TouchEvent) => {
      if (disabled) return;
      setIsDragging(thumb);

      const handleTouchMove = (e: TouchEvent) => {
        if (e.touches[0]) {
          updateValue(e.touches[0].clientX, thumb);
        }
      };

      const handleTouchEnd = () => {
        setIsDragging(null);
        document.removeEventListener('touchmove', handleTouchMove);
        document.removeEventListener('touchend', handleTouchEnd);
      };

      document.addEventListener('touchmove', handleTouchMove);
      document.addEventListener('touchend', handleTouchEnd);
    };


    return (
      <div className={cn('w-full space-y-3', className)} ref={ref}>
        {label && (
          <div className="flex items-center justify-between">
            <label
              htmlFor={id}
              className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200"
            >
              {label}
            </label>
            {showValue && (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={cn(
                  'px-3 py-1 rounded-lg text-sm font-semibold',
                  'bg-mtu-turquoise-500 text-white shadow-sm',
                  'transition-colors duration-200'
                )}
              >
                {formatValue(minValue)} - {formatValue(maxValue)}
              </motion.div>
            )}
          </div>
        )}

        <div className="relative pt-6 pb-8">
          {/* Track Background */}
          <div
            ref={trackRef}
            className={cn(trackVariants({ variant, size }))}
          />

          {/* Active Track Fill */}
          <motion.div
            className={cn(fillVariants({ variant: variant === 'glass' ? 'glass' : 'default', size, glow: variant === 'gradient' }))}
            style={{
              left: `${minPercentage}%`,
              width: `${maxPercentage - minPercentage}%`,
            }}
            initial={{ width: 0 }}
            animate={{ width: `${maxPercentage - minPercentage}%` }}
            transition={{
              type: 'spring',
              stiffness: 300,
              damping: 30,
              duration: isDragging ? 0.1 : 0.5,
            }}
          >
            {/* Animated stripes for visual feedback */}
            {isDragging && (
              <motion.div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage: `repeating-linear-gradient(
                    45deg,
                    transparent,
                    transparent 8px,
                    rgba(255, 255, 255, 0.4) 8px,
                    rgba(255, 255, 255, 0.4) 16px
                  )`,
                  backgroundSize: '24px 24px',
                }}
                animate={{ x: [0, -24] }}
                transition={{
                  duration: 0.5,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
            )}
          </motion.div>

          {/* Min Thumb */}
          <motion.div
            className={cn(thumbVariants({ size, color: 'turquoise' }))}
            style={{ left: `${minPercentage}%` }}
            animate={{
              scale: isDragging === 'min' ? 1.3 : showTooltipMin ? 1.1 : 1,
            }}
            whileHover={!disabled ? { scale: 1.15 } : undefined}
            onMouseDown={handleMouseDown('min')}
            onTouchStart={handleTouchStart('min')}
            onMouseEnter={() => showTooltips && setShowTooltipMin(true)}
            onMouseLeave={() => setShowTooltipMin(false)}
          >
            <GripVertical className="w-3 h-3 text-white" />

            {/* Drag ripple effect */}
            {isDragging === 'min' && (
              <motion.div
                className="absolute inset-0 rounded-full bg-mtu-turquoise-400/50"
                initial={{ scale: 0, opacity: 0.5 }}
                animate={{ scale: 2, opacity: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            )}

            {/* Tooltip */}
            <AnimatePresence>
              {showTooltipMin && showTooltips && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.8 }}
                  animate={{ opacity: 1, y: -10, scale: 1 }}
                  exit={{ opacity: 0, y: -5, scale: 0.8 }}
                  transition={{ duration: 0.15 }}
                  className={cn(
                    'absolute -top-12 left-1/2 transform -translate-x-1/2',
                    'px-2 py-1 rounded-lg text-xs font-semibold',
                    'bg-mtu-navy-900 text-white shadow-lg',
                    'whitespace-nowrap z-10'
                  )}
                >
                  {formatValue(minValue)}
                  <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-px">
                    <div className="border-4 border-transparent border-t-mtu-navy-900" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Max Thumb */}
          <motion.div
            className={cn(thumbVariants({ size, color: 'turquoise' }))}
            style={{ left: `${maxPercentage}%` }}
            animate={{
              scale: isDragging === 'max' ? 1.3 : showTooltipMax ? 1.1 : 1,
            }}
            whileHover={!disabled ? { scale: 1.15 } : undefined}
            onMouseDown={handleMouseDown('max')}
            onTouchStart={handleTouchStart('max')}
            onMouseEnter={() => showTooltips && setShowTooltipMax(true)}
            onMouseLeave={() => setShowTooltipMax(false)}
          >
            <GripVertical className="w-3 h-3 text-white" />

            {/* Drag ripple effect */}
            {isDragging === 'max' && (
              <motion.div
                className="absolute inset-0 rounded-full bg-mtu-turquoise-400/50"
                initial={{ scale: 0, opacity: 0.5 }}
                animate={{ scale: 2, opacity: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            )}

            {/* Tooltip */}
            <AnimatePresence>
              {showTooltipMax && showTooltips && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.8 }}
                  animate={{ opacity: 1, y: -10, scale: 1 }}
                  exit={{ opacity: 0, y: -5, scale: 0.8 }}
                  transition={{ duration: 0.15 }}
                  className={cn(
                    'absolute -top-12 left-1/2 transform -translate-x-1/2',
                    'px-2 py-1 rounded-lg text-xs font-semibold',
                    'bg-mtu-navy-900 text-white shadow-lg',
                    'whitespace-nowrap z-10'
                  )}
                >
                  {formatValue(maxValue)}
                  <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-px">
                    <div className="border-4 border-transparent border-t-mtu-navy-900" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Min/Max Labels */}
          <div className="absolute -bottom-6 left-0 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
            {formatValue(min)}
          </div>
          <div className="absolute -bottom-6 right-0 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
            {formatValue(max)}
          </div>

          {/* Quick adjustment buttons */}
          <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 flex gap-2">
            <motion.button
              type="button"
              onClick={() => {
                const newMin = Math.max(min, minValue - step);
                onChange?.([newMin, maxValue]);
              }}
              disabled={disabled || minValue <= min}
              className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center text-xs',
                'bg-mtu-gray-100 dark:bg-mtu-navy-800',
                'hover:bg-mtu-turquoise-100 dark:hover:bg-mtu-turquoise-900/30',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                'transition-colors duration-200'
              )}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Minus className="w-3 h-3" />
            </motion.button>

            <motion.button
              type="button"
              onClick={() => {
                const newMax = Math.min(max, maxValue + step);
                onChange?.([minValue, newMax]);
              }}
              disabled={disabled || maxValue >= max}
              className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center text-xs',
                'bg-mtu-gray-100 dark:bg-mtu-navy-800',
                'hover:bg-mtu-turquoise-100 dark:hover:bg-mtu-turquoise-900/30',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                'transition-colors duration-200'
              )}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Plus className="w-3 h-3" />
            </motion.button>
          </div>
        </div>

        {/* Error message */}
        <AnimatePresence>
          {hasError && (
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="text-sm text-red-500 flex items-center gap-1.5"
              role="alert"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Hint message */}
        {!hasError && hint && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400"
          >
            {hint}
          </motion.p>
        )}
      </div>
    );
  }
);

RangeSlider.displayName = 'RangeSlider';