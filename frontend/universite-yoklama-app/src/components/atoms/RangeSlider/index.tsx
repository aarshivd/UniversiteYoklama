'use client';

import { forwardRef, useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';

export interface RangeSliderProps {
  min?: number;
  max?: number;
  step?: number;
  value?: [number, number];
  onChange?: (value: [number, number]) => void;
  label?: string;
  hint?: string;
  valueFormatter?: (value: number) => string;
  variant?: 'default' | 'turquoise' | 'orange';
  className?: string;
}

export const RangeSlider = forwardRef<HTMLDivElement, RangeSliderProps>(
  (
    {
      min = 0,
      max = 100,
      step = 1,
      value = [25, 75],
      onChange,
      label,
      hint,
      valueFormatter = (v) => `${v}`,
      variant = 'turquoise',
      className,
    },
    ref
  ) => {
    const trackRef = useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState<'min' | 'max' | null>(null);

    const [minValue, maxValue] = value;

    const minPercentage = ((minValue - min) / (max - min)) * 100;
    const maxPercentage = ((maxValue - min) / (max - min)) * 100;

    const variantColors = {
      default: 'bg-mtu-navy-500',
      turquoise: 'bg-mtu-turquoise-500',
      orange: 'bg-mtu-orange-500',
    };

    const updateValue = useCallback(
      (clientX: number, thumb: 'min' | 'max') => {
        if (!trackRef.current) return;

        const rect = trackRef.current.getBoundingClientRect();
        const percentage = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
        const newValue = Math.round((percentage / 100) * (max - min) / step) * step + min;

        if (thumb === 'min') {
          const clampedValue = Math.min(newValue, maxValue - step);
          onChange?.([Math.max(min, clampedValue), maxValue]);
        } else {
          const clampedValue = Math.max(newValue, minValue + step);
          onChange?.([minValue, Math.min(max, clampedValue)]);
        }
      },
      [min, max, step, minValue, maxValue, onChange]
    );

    const handleMouseDown = (thumb: 'min' | 'max') => (e: React.MouseEvent) => {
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

    return (
      <div className={cn('w-full space-y-3', className)} ref={ref}>
        {label && (
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-mtu-navy-900 dark:text-white">
              {label}
            </label>
            <span className="text-sm font-semibold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
              {valueFormatter(minValue)} - {valueFormatter(maxValue)}
            </span>
          </div>
        )}

        <div className="relative pt-2 pb-6">
          {/* Track Background */}
          <div
            ref={trackRef}
            className="absolute top-1/2 -translate-y-1/2 w-full h-2 rounded-full bg-mtu-gray-200 dark:bg-mtu-navy-700"
          />

          {/* Active Track */}
          <motion.div
            className={cn('absolute top-1/2 -translate-y-1/2 h-2 rounded-full', variantColors[variant])}
            style={{
              left: `${minPercentage}%`,
              width: `${maxPercentage - minPercentage}%`,
            }}
          />

          {/* Min Thumb */}
          <motion.div
            className={cn(
              'absolute top-1/2 -translate-y-1/2 -translate-x-1/2',
              'w-5 h-5 rounded-full cursor-grab',
              'bg-white border-2 shadow-lg',
              variantColors[variant].replace('bg-', 'border-'),
              isDragging === 'min' && 'cursor-grabbing scale-110'
            )}
            style={{ left: `${minPercentage}%` }}
            onMouseDown={handleMouseDown('min')}
            whileHover={{ scale: 1.1 }}
          />

          {/* Max Thumb */}
          <motion.div
            className={cn(
              'absolute top-1/2 -translate-y-1/2 -translate-x-1/2',
              'w-5 h-5 rounded-full cursor-grab',
              'bg-white border-2 shadow-lg',
              variantColors[variant].replace('bg-', 'border-'),
              isDragging === 'max' && 'cursor-grabbing scale-110'
            )}
            style={{ left: `${maxPercentage}%` }}
            onMouseDown={handleMouseDown('max')}
            whileHover={{ scale: 1.1 }}
          />
        </div>

        {hint && (
          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{hint}</p>
        )}
      </div>
    );
  }
);

RangeSlider.displayName = 'RangeSlider';
