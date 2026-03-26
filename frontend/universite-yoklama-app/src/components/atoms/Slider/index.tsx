'use client';


import React, { forwardRef, useState, useId, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva } from 'class-variance-authority';
import { AlertCircle, GripVertical } from 'lucide-react';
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
  showTooltip?: boolean;
  showMarks?: boolean;
  marks?: { value: number; label: string }[];
  valueSuffix?: string;
  valueFormatter?: (value: number) => string;
  variant?: 'default' | 'glass' | 'gradient';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  id?: string;
}

const trackVariants = cva(
  'absolute w-full rounded-full transition-all duration-300',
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
        xl: 'h-4',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

const fillVariants = cva(
  'absolute rounded-full transition-all duration-300',
  {
    variants: {
      color: {
        turquoise: 'bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600',
        navy: 'bg-gradient-to-r from-mtu-navy-500 to-mtu-navy-700',
        gradient: 'bg-gradient-to-r from-mtu-turquoise-500 via-mtu-gold-500 to-mtu-orange-500',
        success: 'bg-gradient-to-r from-emerald-400 to-emerald-600',
        warning: 'bg-gradient-to-r from-amber-400 to-amber-600',
        error: 'bg-gradient-to-r from-red-400 to-red-600',
        premium: 'bg-gradient-to-r from-mtu-gold-400 via-mtu-gold-500 to-mtu-gold-600',
      },
      size: {
        sm: 'h-1.5',
        md: 'h-2',
        lg: 'h-3',
        xl: 'h-4',
      },
      glow: {
        true: '',
        false: '',
      },
    },
    compoundVariants: [
      {
        color: 'turquoise',
        glow: true,
        className: 'shadow-lg shadow-mtu-turquoise-500/50',
      },
      {
        color: 'gradient',
        glow: true,
        className: 'shadow-lg shadow-mtu-turquoise-500/30',
      },
      {
        color: 'premium',
        glow: true,
        className: 'shadow-lg shadow-mtu-gold-500/50',
      },
    ],
    defaultVariants: {
      color: 'turquoise',
      size: 'md',
      glow: false,
    },
  }
);

const thumbVariants = cva(
  'absolute rounded-full border-2 shadow-lg transition-all duration-200 flex items-center justify-center',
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
        success: 'bg-emerald-500 border-white shadow-emerald-500/30',
        warning: 'bg-amber-500 border-white shadow-amber-500/30',
        error: 'bg-red-500 border-white shadow-red-500/30',
        premium: 'bg-gradient-to-r from-mtu-gold-400 to-mtu-gold-600 border-white shadow-mtu-gold-500/30',
      },
    },
    defaultVariants: {
      size: 'md',
      color: 'turquoise',
    },
  }
);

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
      showTooltip = false,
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
    const [showTooltipValue, setShowTooltipValue] = useState(false);
    const [internalValue, setInternalValue] = useState(value);
    const generatedId = useId();
    const sliderId = id || generatedId;
    const hasError = !!error;
    const tooltipRef = useRef<HTMLDivElement>(null);

    // Update internal value when prop changes
    useEffect(() => {
      setInternalValue(value);
    }, [value]);

    const percentage = ((internalValue - min) / (max - min)) * 100;
    const thumbSize = size === 'xl' ? 24 : size === 'lg' ? 20 : size === 'sm' ? 12 : 16;

    const formatValue = (val: number): string => {
      if (valueFormatter) return valueFormatter(val);
      return `${val}${valueSuffix}`;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = Number(e.target.value);
      setInternalValue(newValue);
      onChange?.(newValue);
    };

    const handleMouseEnter = () => {
      if (showTooltip && !disabled) {
        setShowTooltipValue(true);
      }
    };

    const handleMouseLeave = () => {
      if (showTooltip) {
        setShowTooltipValue(false);
      }
    };

    const handleMouseDown = () => {
      setIsDragging(true);
      if (showTooltip && !disabled) {
        setShowTooltipValue(true);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      if (showTooltip && !isDragging) {
        setTimeout(() => setShowTooltipValue(false), 1000);
      }
    };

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
              animate={{
                scale: isDragging ? 1.05 : 1,
                opacity: 1,
                backgroundColor: isDragging ? 'rgb(20, 167, 205)' : undefined,
              }}
              className={cn(
                'px-3 py-1 rounded-lg text-sm font-semibold',
                'bg-mtu-turquoise-500 text-white shadow-sm',
                'transition-colors duration-200'
              )}
            >
              {formatValue(internalValue)}
            </motion.div>
          )}
        </div>

        <div className="relative pt-6 pb-6">
          {/* Track Background */}
          <div
            className={cn(trackVariants({ variant: variant === 'glass' ? 'glass' : 'default', size }))}
          />

          {/* Active Track Fill */}
          <motion.div
            className={cn(fillVariants({ color: 'turquoise', size, glow: variant === 'glass' }))}
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{
              type: 'spring',
              stiffness: 300,
              damping: 30,
              duration: isDragging ? 0.1 : 0.5,
            }}
          >
            {/* Animated stripes for visual feedback */}
            <motion.div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: `repeating-linear-gradient(
                  45deg,
                  transparent,
                  transparent 8px,
                  rgba(255, 255, 255, 0.3) 8px,
                  rgba(255, 255, 255, 0.3) 16px
                )`,
                backgroundSize: '24px 24px',
              }}
              animate={isDragging ? { x: [0, -24] } : { x: 0 }}
              transition={{
                duration: 0.5,
                repeat: isDragging ? Infinity : 0,
                ease: 'linear',
              }}
            />
          </motion.div>

          {/* Slider Input */}
          <input
            ref={ref}
            id={sliderId}
            type="range"
            min={min}
            max={max}
            step={step}
            value={internalValue}
            onChange={handleChange}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onTouchStart={handleMouseDown}
            onTouchEnd={handleMouseUp}
            disabled={disabled}
            className="slider-input absolute w-full h-6 opacity-0 cursor-pointer disabled:cursor-not-allowed -top-3"
            {...{
              'aria-valuemin': min,
              'aria-valuemax': max,
              'aria-valuenow': internalValue,
              'aria-invalid': hasError,
            }}
          />

          {/* Thumb */}
          <motion.div
            className={cn(thumbVariants({ size, color: 'turquoise' }))}
            style={{
              left: `calc(${percentage}% - ${thumbSize / 2}px)`,
            }}
            animate={{
              scale: isDragging ? 1.3 : showTooltipValue ? 1.1 : 1,
            }}
            whileHover={{ scale: !disabled ? 1.15 : 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            {/* Thumb Icon */}
            <GripVertical className="w-3 h-3 text-white" />

            {/* Drag ripple effect */}
            {isDragging && (
              <motion.div
                className="absolute inset-0 rounded-full bg-mtu-turquoise-400/50"
                initial={{ scale: 0, opacity: 0.5 }}
                animate={{ scale: 2, opacity: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            )}

            {/* Tooltip */}
            <AnimatePresence>
              {showTooltipValue && (
                <motion.div
                  ref={tooltipRef}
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
                  {formatValue(internalValue)}
                  <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-px">
                    <div className="border-4 border-transparent border-t-mtu-navy-900" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Min/Max Labels */}
          <div className="absolute -bottom-6 left-0 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
            {min}
          </div>
          <div className="absolute -bottom-6 right-0 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
            {max}
          </div>

          {/* Marks */}
          {showMarks && marks && (
            <div className="absolute w-full -bottom-8">
              {marks.map((mark) => {
                const markPercentage = ((mark.value - min) / (max - min)) * 100;
                return (
                  <motion.button
                    key={mark.value}
                    type="button"
                    onClick={() => !disabled && onChange?.(mark.value)}
                    className={cn(
                      'absolute text-xs transition-all duration-200',
                      'transform -translate-x-1/2',
                      internalValue === mark.value
                        ? 'text-mtu-turquoise-600 font-semibold scale-110'
                        : 'text-mtu-gray-500 hover:text-mtu-navy-700',
                      disabled && 'cursor-not-allowed opacity-50'
                    )}
                    style={{ left: `${markPercentage}%` }}
                    whileHover={{ scale: !disabled ? 1.1 : 1 }}
                    whileTap={{ scale: !disabled ? 0.9 : 1 }}
                  >
                    <div className="w-1 h-1 bg-current rounded-full mb-1 mx-auto" />
                    {mark.label}
                  </motion.button>
                );
              })}
            </div>
          )}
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

Slider.displayName = 'Slider';