'use client';


import { forwardRef, useId, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { Sun, Moon, Check, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

const switchVariants = cva(
  'relative rounded-full transition-all duration-200 cursor-pointer',
  {
    variants: {
      variant: {
        default: [
          // Light mode - unchecked: darker gray track for contrast on white backgrounds
          'bg-mtu-gray-400',
          // Light mode - checked: turquoise track
          'peer-checked:bg-mtu-turquoise-500',
          // Dark mode - unchecked: navy track
          'dark:bg-mtu-navy-600',
          // Dark mode - checked: turquoise track
          'dark:peer-checked:bg-mtu-turquoise-500',
          // Inner shadow for depth
          'shadow-inner',
        ].join(' '),
        glass: [
          'backdrop-blur-md',
          // Light mode - gray semi-transparent for visibility
          'bg-mtu-gray-400/60',
          'peer-checked:bg-mtu-turquoise-500/80',
          // Dark mode - darker semi-transparent background
          'dark:bg-white/10',
          'dark:peer-checked:bg-mtu-turquoise-500/80',
          // Border for visibility
          'border border-mtu-gray-400 dark:border-white/20',
          'peer-checked:border-mtu-turquoise-400/50',
        ].join(' '),
        gradient: [
          // Light mode unchecked: darker gray for visibility
          'bg-mtu-gray-400',
          // Dark mode unchecked: navy
          'dark:bg-mtu-navy-600',
          // Checked state: gradient
          'peer-checked:bg-gradient-to-r peer-checked:from-mtu-turquoise-400 peer-checked:to-mtu-turquoise-600',
          // Inner shadow for depth
          'shadow-inner',
        ].join(' '),
        premium: [
          // Light mode unchecked: darker gray for visibility
          'bg-mtu-gray-400',
          // Dark mode unchecked: navy
          'dark:bg-mtu-navy-600',
          // Checked state: gold gradient
          'peer-checked:bg-gradient-to-r peer-checked:from-mtu-gold-400 peer-checked:to-mtu-gold-600',
          // Inner shadow for depth
          'shadow-inner',
        ].join(' '),
      },
      size: {
        sm: 'h-5 w-9',
        md: 'h-6 w-11',
        lg: 'h-7 w-14',
        xl: 'h-8 w-16',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

const thumbVariants = cva(
  // White thumb with strong shadow for visibility on all backgrounds
  'absolute rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.2),0_1px_2px_rgba(0,0,0,0.1)] flex items-center justify-center transition-all ring-1 ring-black/5',
  {
    variants: {
      size: {
        sm: 'h-4 w-4 top-0.5 left-0.5',
        md: 'h-5 w-5 top-0.5 left-0.5',
        lg: 'h-6 w-6 top-0.5 left-0.5',
        xl: 'h-7 w-7 top-0.5 left-0.5',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
);

export interface SwitchProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'>,
    VariantProps<typeof switchVariants> {
  label?: string;
  description?: string;
  showIcons?: boolean;
  onIcon?: LucideIcon | React.ReactNode;
  offIcon?: LucideIcon | React.ReactNode;
  glow?: boolean;
  animated?: boolean;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  (
    {
      label,
      description,
      variant = 'default',
      size = 'md',
      showIcons = false,
      onIcon: OnIcon = Check,
      offIcon: OffIcon = X,
      glow = false,
      animated = true,
      className,
      id,
      checked,
      disabled,
      onChange
    },
    ref
  ) => {
  
    const generatedId = useId();
    const switchId = id || generatedId;
    const [isChecked, setIsChecked] = useState(checked || false);
    const [isHovered, setIsHovered] = useState(false);

    // Controlled component: sync internal state with checked prop
    useEffect(() => {
  
      if (checked !== undefined) {
        setIsChecked(checked);
      }
    }, [checked]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  
      setIsChecked(e.target.checked);
      onChange?.(e);
    };

    const translateX = {
      sm: isChecked ? 16 : 0,
      md: isChecked ? 20 : 0,
      lg: isChecked ? 28 : 0,
      xl: isChecked ? 34 : 0,
    };

    const iconSize = {
      sm: 'h-2.5 w-2.5',
      md: 'h-3 w-3',
      lg: 'h-3.5 w-3.5',
      xl: 'h-4 w-4',
    };

    const renderIcon = (icon: LucideIcon | React.ReactNode, isOn: boolean) => {
  
      if (!showIcons) return null;
      
      const iconClass = cn(iconSize[size || 'md'], isOn ? 'text-mtu-turquoise-600' : 'text-mtu-gray-400');
      
      if (React.isValidElement(icon)) {
        return React.cloneElement(icon as React.ReactElement<{ className?: string }>, { className: iconClass });
      } else if (typeof icon === 'function') {
        const IconComponent = icon as LucideIcon;
        return <IconComponent className={iconClass} />;
      }
      return null;
    };

    return (
      <div className={cn('flex items-center gap-3', className)}>
        <div 
          className="relative"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <input
            ref={ref}
            type="checkbox"
            id={switchId}
            checked={isChecked}
            onChange={handleChange}
            disabled={disabled}
            className="peer sr-only"
            role="switch"
            {...(isChecked ? { 'aria-checked': 'true' as const } : { 'aria-checked': 'false' as const })}
          />
          <label
            htmlFor={switchId}
            className={cn(
              switchVariants({ variant, size }),
              'peer-focus-visible:ring-2 peer-focus-visible:ring-mtu-turquoise-500/20 peer-focus-visible:ring-offset-2',
              'peer-disabled:opacity-50 peer-disabled:cursor-not-allowed',
              glow && isChecked && 'shadow-lg shadow-mtu-turquoise-500/30',
              disabled && 'cursor-not-allowed opacity-50'
            )}
          >
            {/* Track Icons/Labels */}
            {variant === 'default' && size === 'xl' && (
              <div className="absolute inset-0 flex items-center justify-between px-2">
                <span className={cn(
                  'text-[10px] font-semibold transition-opacity',
                  isChecked ? 'opacity-100 text-white' : 'opacity-0'
                )}>
                  ON
                </span>
                <span className={cn(
                  'text-[10px] font-semibold transition-opacity',
                  !isChecked ? 'opacity-100 text-mtu-gray-600' : 'opacity-0'
                )}>
                  OFF
                </span>
              </div>
            )}

            {/* Thumb */}
            <motion.div
              className={cn(
                thumbVariants({ size }),
                disabled ? '' : 'active:scale-110'
              )}
              animate={{ x: translateX[size || 'md'] }}
              transition={animated ? { type: 'spring', stiffness: 500, damping: 30 } : { duration: 0 }}
            >
              <AnimatePresence mode="wait">
                {showIcons && (
                  <motion.div
                    key={isChecked ? 'on' : 'off'}
                    initial={animated ? { scale: 0, rotate: -180 } : undefined}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={animated ? { scale: 0, rotate: 180 } : undefined}
                    transition={{ duration: 0.2 }}
                  >
                    {renderIcon(isChecked ? OnIcon : OffIcon, isChecked)}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Hover effect */}
              {glow && isHovered && !disabled && (
                <motion.div
                  className="absolute inset-0 rounded-full"
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: [0, 0.3, 0],
                    scale: [1, 1.5, 1.5],
                  }}
                  transition={{ duration: 0.5 }}
                  style={{
                    background: isChecked
                      ? 'radial-gradient(circle, rgba(18, 167, 205, 0.3), transparent)'
                      : 'radial-gradient(circle, rgba(114, 114, 113, 0.3), transparent)',
                  }}
                />
              )}
            </motion.div>
          </label>
        </div>

        {(label || description) && (
          <div className="flex flex-col">
            {label && (
              <label
                htmlFor={switchId}
                className={cn(
                  'text-sm font-medium cursor-pointer select-none',
                  'text-mtu-navy-900 dark:text-white',
                  disabled && 'opacity-50 cursor-not-allowed'
                )}
              >
                {label}
              </label>
            )}
            {description && (
              <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 select-none">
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

// SwitchGroup Component
export interface SwitchGroupProps {
  children: React.ReactNode;
  label?: string;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export function SwitchGroup({
  children,
  label,
  orientation = 'vertical',
  className,
}: SwitchGroupProps) {
  return (
    <div className={cn('space-y-2', className)} role="group" aria-label={label}>
      {label && (
        <p className="text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200 mb-3">
          {label}
        </p>
      )}
      <div
        className={cn(
          orientation === 'horizontal' 
            ? 'flex flex-wrap gap-6' 
            : 'space-y-4'
        )}
      >
        {children}
      </div>
    </div>
  );
}

// ThemeSwitch - Özel tema switch'i
export const ThemeSwitch = forwardRef<HTMLInputElement, Omit<SwitchProps, 'onIcon' | 'offIcon'>>(
  (props, ref) => (
    <Switch
      ref={ref}
      variant="gradient"
      showIcons
      onIcon={Moon}
      offIcon={Sun}
      {...props}
    />
  )
);

ThemeSwitch.displayName = 'ThemeSwitch';

export { switchVariants, thumbVariants };

// Add React import
import React from 'react';
