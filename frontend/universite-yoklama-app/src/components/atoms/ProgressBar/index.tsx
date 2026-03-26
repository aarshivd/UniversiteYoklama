'use client';


import { motion } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const progressBarVariants = cva(
  'relative w-full overflow-hidden rounded-full transition-all duration-200',
  {
    variants: {
      variant: {
        default: 'bg-mtu-gray-200 dark:bg-mtu-navy-800',
        glass: 'backdrop-blur-md bg-white/20 dark:bg-white/5 border border-white/20',
        gradient: 'bg-gradient-to-r from-mtu-gray-200 to-mtu-gray-300 dark:from-mtu-navy-800 dark:to-mtu-navy-700',
      },
      size: {
        xs: 'h-1',
        sm: 'h-2',
        md: 'h-3',
        lg: 'h-4',
        xl: 'h-6',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

const progressFillVariants = cva(
  'h-full rounded-full transition-all duration-500 ease-out relative overflow-hidden',
  {
    variants: {
      color: {
        turquoise: 'bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600',
        navy: 'bg-gradient-to-r from-mtu-navy-500 to-mtu-navy-700',
        gradient: 'bg-[linear-gradient(to_right,var(--color-mtu-gold-400)_0%,var(--color-mtu-turquoise-400)_25%,var(--color-mtu-turquoise-500)_60%,var(--color-mtu-navy-600)_100%)]',
        success: 'bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600',
        warning: 'bg-gradient-to-r from-mtu-gold-400 to-mtu-gold-600',
        error: 'bg-gradient-to-r from-mtu-orange-400 to-mtu-orange-600',
        premium: 'bg-gradient-to-r from-mtu-gold-400 via-mtu-gold-500 to-mtu-gold-600',
      },
      animated: {
        true: '',
        false: '',
      },
      striped: {
        true: '',
        false: '',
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
      animated: false,
      striped: false,
      glow: false,
    },
  }
);

export interface ProgressBarProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'color'>,
    VariantProps<typeof progressBarVariants> {
  value: number; // 0-100
  max?: number;
  label?: string;
  showPercentage?: boolean;
  color?: VariantProps<typeof progressFillVariants>['color'];
  animated?: boolean;
  striped?: boolean;
  glow?: boolean;
  indeterminate?: boolean;
}

export function ProgressBar({
  value,
  max = 100,
  label,
  showPercentage = false,
  variant = 'default',
  size = 'md',
  color = 'turquoise',
  animated = false,
  striped = false,
  glow = false,
  indeterminate = false,
  className,
  ...props
}: ProgressBarProps) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  return (
    <div className={cn('w-full space-y-2', className)} {...props}>
      {/* Label & Percentage */}
      {(label || showPercentage) && (
        <div className="flex items-center justify-between text-sm">
          {label && (
            <span className="font-medium text-mtu-navy-700 dark:text-mtu-gray-300">
              {label}
            </span>
          )}
          {showPercentage && !indeterminate && (
            <motion.span
              key={percentage}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-mtu-gray-600 dark:text-mtu-gray-400 font-semibold"
            >
              {Math.round(percentage)}%
            </motion.span>
          )}
        </div>
      )}

      {/* Progress Track */}
      <div
        className={cn(progressBarVariants({ variant, size }))}
        role="progressbar"
        {...(!indeterminate && {
          'aria-valuenow': value,
          'aria-valuemin': 0,
          'aria-valuemax': max,
        })}
        aria-label={label}
      >
        {indeterminate ? (
          /* Indeterminate loading animation */
          <motion.div
            className={cn(
              progressFillVariants({ color, glow }),
              'absolute inset-y-0 w-1/3'
            )}
            animate={{
              x: ['-100%', '400%'],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ) : (
          /* Normal progress fill */
          <motion.div
            className={cn(progressFillVariants({ color, animated, striped, glow }))}
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{
              duration: animated ? 0.8 : 0.5,
              ease: 'easeOut',
            }}
          >
            {/* Animated stripes */}
            {striped && (
              <motion.div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage: `repeating-linear-gradient(
                    45deg,
                    transparent,
                    transparent 10px,
                    rgba(255, 255, 255, 0.1) 10px,
                    rgba(255, 255, 255, 0.1) 20px
                  )`,
                }}
                animate={animated ? { x: [0, 20] } : {}}
                transition={{
                  duration: 1,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
            )}

            {/* Shimmer effect */}
            {animated && !striped && (
              <motion.div
                className="absolute inset-0"
                style={{
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
                }}
                animate={{ x: ['-100%', '200%'] }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}

// Circular Progress Component
export interface CircularProgressProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  showPercentage?: boolean;
  color?: 'turquoise' | 'navy' | 'gradient' | 'success' | 'warning' | 'error' | 'premium';
  glow?: boolean;
  animated?: boolean;
  className?: string;
  textClassName?: string;
}

export function CircularProgress({
  value,
  max = 100,
  size = 120,
  strokeWidth = 8,
  label,
  showPercentage = true,
  color = 'turquoise',
  glow = false,
  animated = true,
  className,
  textClassName,
}: CircularProgressProps) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;

  const colorMap = {
    turquoise: 'stroke-mtu-turquoise-500',
    navy: 'stroke-mtu-navy-600',
    gradient: 'stroke-mtu-turquoise-500',
    success: 'stroke-mtu-turquoise-500',
    warning: 'stroke-mtu-gold-500',
    error: 'stroke-mtu-orange-500',
    premium: 'stroke-mtu-gold-500',
  };

  return (
    <div 
      className={cn(
        'relative inline-flex items-center justify-center',
        glow && 'filter drop-shadow-lg',
        className
      )}
    >
      <svg width={size} height={size} className="transform -rotate-90">
        <defs>
          {color === 'gradient' && (
            <linearGradient id="progress-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#12A7CD" />
              <stop offset="50%" stopColor="#B99C71" />
              <stop offset="100%" stopColor="#EF7F1A" />
            </linearGradient>
          )}
          {color === 'premium' && (
            <linearGradient id="premium-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#c3a773" />
              <stop offset="50%" stopColor="#B99C71" />
              <stop offset="100%" stopColor="#9a7d52" />
            </linearGradient>
          )}
        </defs>

        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          className="stroke-mtu-gray-200 dark:stroke-mtu-navy-800"
          fill="none"
        />

        {/* Progress circle */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          stroke={color === 'gradient' ? 'url(#progress-gradient)' : color === 'premium' ? 'url(#premium-gradient)' : undefined}
          className={color !== 'gradient' && color !== 'premium' ? colorMap[color] : ''}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          style={{
            strokeDasharray: circumference,
            filter: glow ? `drop-shadow(0 0 8px ${color === 'turquoise' ? 'rgba(18, 167, 205, 0.5)' : color === 'premium' ? 'rgba(185, 156, 113, 0.5)' : 'rgba(0,0,0,0.2)'})` : undefined,
          }}
          transition={{ duration: animated ? 0.8 : 0, ease: 'easeOut' }}
        />
      </svg>

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {showPercentage && (
          <motion.span
            key={percentage}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={textClassName || "text-2xl font-bold text-mtu-navy-900 dark:text-white"}
          >
            {Math.round(percentage)}%
          </motion.span>
        )}
        {label && (
          <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 mt-1">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}

// Steps Progress Component
export interface StepsProgressProps {
  steps: string[];
  currentStep: number;
  variant?: 'default' | 'glass';
  color?: 'turquoise' | 'navy' | 'gradient' | 'premium';
  className?: string;
}

export function StepsProgress({
  steps,
  currentStep,
  variant = 'default',
  color = 'turquoise',
  className,
}: StepsProgressProps) {
  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-center justify-between">
        {steps.map((_step, index) => {
  
          const isActive = index === currentStep;
          const isCompleted = index < currentStep;

          return (
            <React.Fragment key={index}>
              {/* Step Circle */}
              <motion.div
                className={cn(
                  'flex items-center justify-center w-10 h-10 rounded-full font-semibold text-sm',
                  variant === 'glass' && 'backdrop-blur-md',
                  isCompleted || isActive
                    ? color === 'gradient'
                      ? 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-gold-500 text-white'
                      : color === 'premium'
                      ? 'bg-gradient-to-r from-mtu-gold-400 to-mtu-gold-600 text-white'
                      : 'bg-mtu-turquoise-500 text-white'
                    : variant === 'glass'
                    ? 'bg-white/20 border border-white/30 text-white'
                    : 'bg-mtu-gray-200 dark:bg-mtu-navy-800 text-mtu-gray-600 dark:text-mtu-gray-400'
                )}
                initial={{ scale: 0.8 }}
                animate={{ scale: isActive ? 1.1 : 1 }}
                transition={{ duration: 0.3 }}
              >
                {isCompleted ? '✓' : index + 1}
              </motion.div>

              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div className="flex-1 mx-2">
                  <div className={cn(
                    'h-1 rounded-full overflow-hidden',
                    variant === 'glass' 
                      ? 'backdrop-blur-md bg-white/10 border border-white/20' 
                      : 'bg-mtu-gray-200 dark:bg-mtu-navy-800'
                  )}>
                    <motion.div
                      className={cn(
                        'h-full rounded-full',
                        color === 'gradient'
                          ? 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-gold-500'
                          : color === 'premium'
                          ? 'bg-gradient-to-r from-mtu-gold-400 to-mtu-gold-600'
                          : 'bg-mtu-turquoise-500'
                      )}
                      initial={{ width: 0 }}
                      animate={{ width: isCompleted ? '100%' : '0%' }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    />
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Step Labels */}
      <div className="flex justify-between mt-2">
        {steps.map((step, index) => (
          <span
            key={index}
            className={cn(
              'text-xs',
              index <= currentStep
                ? 'text-mtu-navy-700 dark:text-white font-medium'
                : 'text-mtu-gray-400 dark:text-mtu-gray-500'
            )}
          >
            {step}
          </span>
        ))}
      </div>
    </div>
  );
}

export { progressBarVariants, progressFillVariants };

// Add React import
import React from 'react';
