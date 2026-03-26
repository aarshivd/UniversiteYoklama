'use client';


import React, { forwardRef } from 'react';
import { motion, type Transition } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

// ═══════════════════════════════════════════════════════════════════════════════
// ICON VARIANTS - CVA
// ═══════════════════════════════════════════════════════════════════════════════

const iconVariants = cva(
  'inline-flex shrink-0 transition-all duration-200',
  {
    variants: {
      size: {
        xs: 'h-3 w-3',
        sm: 'h-4 w-4',
        md: 'h-5 w-5',
        lg: 'h-6 w-6',
        xl: 'h-8 w-8',
        '2xl': 'h-10 w-10',
        '3xl': 'h-12 w-12',
        '4xl': 'h-16 w-16',
        '5xl': 'h-20 w-20',
      },
      color: {
        default: 'text-current',
        navy: 'text-mtu-navy-600 dark:text-mtu-navy-400',
        turquoise: 'text-mtu-turquoise-500',
        orange: 'text-mtu-orange-500',
        gold: 'text-mtu-gold-500',
        gray: 'text-mtu-gray-500 dark:text-mtu-gray-400',
        success: 'text-emerald-500',
        warning: 'text-amber-500',
        error: 'text-red-500',
        white: 'text-white',
        muted: 'text-mtu-gray-400 dark:text-mtu-gray-600',
        inherit: 'text-inherit',
      },
    },
    defaultVariants: {
      size: 'md',
      color: 'default',
    },
  }
);

const iconContainerVariants = cva(
  'inline-flex items-center justify-center shrink-0 rounded-xl transition-all duration-300',
  {
    variants: {
      size: {
        xs: 'h-6 w-6',
        sm: 'h-8 w-8',
        md: 'h-10 w-10',
        lg: 'h-12 w-12',
        xl: 'h-16 w-16',
        '2xl': 'h-20 w-20',
      },
      variant: {
        default: 'bg-transparent hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800',
        solid: 'shadow-sm',
        soft: 'shadow-sm',
        outline: 'border-2 border-current bg-transparent',
        glass: 'backdrop-blur-lg bg-white/10 dark:bg-white/5 border border-white/20 dark:border-white/10 shadow-lg',
        'glass-light': 'backdrop-blur-md bg-white/80 dark:bg-mtu-navy-900/80 border border-mtu-gray-200/50',
        gradient: 'bg-gradient-to-br from-mtu-turquoise-500 to-mtu-navy-600 shadow-lg',
        glow: 'shadow-lg',
      },
      color: {
        navy: '',
        turquoise: '',
        orange: '',
        gold: '',
        success: '',
        warning: '',
        error: '',
        default: '',
      },
    },
    compoundVariants: [
      // Solid variant colors
      {
        variant: 'solid',
        color: 'navy',
        className: 'bg-mtu-navy-100 dark:bg-mtu-navy-800 text-mtu-navy-600 dark:text-mtu-navy-400',
      },
      {
        variant: 'solid',
        color: 'turquoise',
        className: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-900/20 text-mtu-turquoise-600',
      },
      {
        variant: 'solid',
        color: 'orange',
        className: 'bg-mtu-orange-100 dark:bg-mtu-orange-900/20 text-mtu-orange-600',
      },
      {
        variant: 'solid',
        color: 'gold',
        className: 'bg-mtu-gold-100 dark:bg-mtu-gold-900/20 text-mtu-gold-600',
      },
      {
        variant: 'solid',
        color: 'success',
        className: 'bg-emerald-100 dark:bg-emerald-900/20 text-emerald-600',
      },
      {
        variant: 'solid',
        color: 'warning',
        className: 'bg-amber-100 dark:bg-amber-900/20 text-amber-600',
      },
      {
        variant: 'solid',
        color: 'error',
        className: 'bg-red-100 dark:bg-red-900/20 text-red-600',
      },
      // Soft variant colors
      {
        variant: 'soft',
        color: 'navy',
        className: 'bg-mtu-navy-50 dark:bg-mtu-navy-900/30 text-mtu-navy-600 dark:text-mtu-navy-400',
      },
      {
        variant: 'soft',
        color: 'turquoise',
        className: 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/30 text-mtu-turquoise-600',
      },
      {
        variant: 'soft',
        color: 'orange',
        className: 'bg-mtu-orange-50 dark:bg-mtu-orange-900/30 text-mtu-orange-600',
      },
      {
        variant: 'soft',
        color: 'gold',
        className: 'bg-mtu-gold-50 dark:bg-mtu-gold-900/30 text-mtu-gold-600',
      },
      // Glow variant colors
      {
        variant: 'glow',
        color: 'turquoise',
        className: 'shadow-mtu-turquoise-500/30 text-mtu-turquoise-500',
      },
      {
        variant: 'glow',
        color: 'navy',
        className: 'shadow-mtu-navy-500/30 text-mtu-navy-600',
      },
      {
        variant: 'glow',
        color: 'gold',
        className: 'shadow-mtu-gold-500/30 text-mtu-gold-500',
      },
      // Gradient variant
      {
        variant: 'gradient',
        className: 'text-white',
      },
    ],
    defaultVariants: {
      size: 'md',
      variant: 'default',
      color: 'default',
    },
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export interface IconProps extends VariantProps<typeof iconVariants> {
  icon: LucideIcon | React.ComponentType<{ className?: string }>;
  className?: string;
  'aria-label'?: string;
}

export interface IconContainerProps extends VariantProps<typeof iconContainerVariants> {
  icon: LucideIcon | React.ComponentType<{ className?: string }>;
  className?: string;
  onClick?: () => void;
  'aria-label'?: string;
  disabled?: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ANIMATED ICON VARIANTS
// ═══════════════════════════════════════════════════════════════════════════════

const animatedIconVariants = {
  spin: {
    animate: { rotate: 360 },
    transition: { duration: 1, repeat: Infinity, ease: 'linear' },
  },
  pulse: {
    animate: { scale: [1, 1.1, 1] },
    transition: { duration: 2, repeat: Infinity, ease: 'easeInOut' },
  },
  bounce: {
    animate: { y: [0, -4, 0] },
    transition: { duration: 1, repeat: Infinity, ease: 'easeInOut' },
  },
  wiggle: {
    animate: { rotate: [0, -5, 5, -5, 0] },
    transition: { duration: 0.5, repeat: Infinity, ease: 'easeInOut' },
  },
  heartbeat: {
    animate: { scale: [1, 1.2, 1] },
    transition: { duration: 1, repeat: Infinity, ease: 'easeInOut' },
  },
  shake: {
    animate: { x: [0, -2, 2, -2, 2, 0] },
    transition: { duration: 0.5, repeat: Infinity, ease: 'easeInOut' },
  },
};

export interface AnimatedIconProps extends IconProps {
  animation?: keyof typeof animatedIconVariants | 'none';
  duration?: number;
  repeat?: number | 'infinite';
}

// ═══════════════════════════════════════════════════════════════════════════════
// SIMPLE ICON WRAPPER
// ═══════════════════════════════════════════════════════════════════════════════

export const Icon = forwardRef<HTMLSpanElement, IconProps>(
  ({ icon: IconComponent, size, color, className, 'aria-label': ariaLabel, ...props }, ref) => {
  
    return (
      <span
        ref={ref}
        className={cn(iconVariants({ size, color }), className)}
        aria-label={ariaLabel}
        {...props}
      >
        <IconComponent className="h-full w-full" />
      </span>
    );
  }
);

Icon.displayName = 'Icon';

// ═══════════════════════════════════════════════════════════════════════════════
// ANIMATED ICON WRAPPER
// ═══════════════════════════════════════════════════════════════════════════════

export const AnimatedIcon = forwardRef<HTMLSpanElement, AnimatedIconProps>(
  ({ animation = 'none', duration, repeat, ...props }, ref) => {
  
    const baseAnimationProps = animation !== 'none' ? animatedIconVariants[animation] : undefined;

    return (
      <motion.span
        ref={ref}
        animate={baseAnimationProps?.animate}
        transition={
          ({
            ...(baseAnimationProps?.transition ?? {}),
            ...(duration !== undefined && { duration }),
            ...(repeat !== undefined && { repeat: repeat === 'infinite' ? Infinity : repeat }),
          } as Transition)
        }
        className={cn(iconVariants({ size: props.size, color: props.color }), props.className)}
        aria-label={props['aria-label']}
      >
        <props.icon className="h-full w-full" />
      </motion.span>
    );
  }
);

AnimatedIcon.displayName = 'AnimatedIcon';

// ═══════════════════════════════════════════════════════════════════════════════
// ICON WITH CONTAINER/BACKGROUND
// ═══════════════════════════════════════════════════════════════════════════════

export const IconContainer = forwardRef<HTMLDivElement, IconContainerProps>(
  (
    {
      icon: IconComponent,
      size,
      variant,
      color,
      className,
      onClick,
      disabled = false,
      'aria-label': ariaLabel,
      ...props
    },
    ref
  ) => {
  
    const iconSize =
      size === 'xs' ? 'sm' : size === 'sm' ? 'md' : size === 'md' ? 'lg' : size === 'lg' ? 'xl' : '2xl';

    return (
      <motion.div
        ref={ref}
        className={cn(
          iconContainerVariants({ size, variant, color }),
          onClick && !disabled && 'cursor-pointer',
          disabled && 'opacity-50 cursor-not-allowed',
          className
        )}
        onClick={disabled ? undefined : onClick}
        role={onClick ? 'button' : ariaLabel ? 'img' : undefined}
        aria-label={ariaLabel}
        tabIndex={onClick && !disabled ? 0 : undefined}
        onKeyDown={
          onClick && !disabled
            ? (e) => {
  
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick();
                }
              }
            : undefined
        }
        whileHover={!disabled ? { scale: 1.05 } : undefined}
        whileTap={!disabled ? { scale: 0.95 } : undefined}
        transition={{ type: 'spring', stiffness: 400, damping: 17 }}
        {...props}
      >
        <Icon
          icon={IconComponent}
          size={iconSize as VariantProps<typeof iconVariants>['size']}
          color={variant === 'gradient' ? 'white' : color}
        />
      </motion.div>
    );
  }
);

IconContainer.displayName = 'IconContainer';

// ═══════════════════════════════════════════════════════════════════════════════
// INTERACTIVE ICON BUTTON
// ═══════════════════════════════════════════════════════════════════════════════

export interface IconButtonProps extends IconContainerProps {
  tooltip?: string;
  loading?: boolean;
  variant?: 'default' | 'solid' | 'soft' | 'outline' | 'glass' | 'glass-light' | 'gradient' | 'glow';
}

export const IconButton = forwardRef<HTMLDivElement, IconButtonProps>(
  ({ tooltip, loading, variant = 'default', icon, ...props }, ref) => {
  
    return (
      <div className="relative group">
        <IconContainer
          ref={ref}
          variant={variant}
          icon={icon}
          {...props}
        />
        {tooltip && (
          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-mtu-navy-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-10">
            {tooltip}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-px border-4 border-transparent border-t-mtu-navy-900" />
          </div>
        )}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-current/20 rounded-xl">
            <AnimatedIcon icon={icon} animation="spin" size="sm" color="white" />
          </div>
        )}
      </div>
    );
  }
);

IconButton.displayName = 'IconButton';

// ═══════════════════════════════════════════════════════════════════════════════
// ICON GROUP COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export interface IconGroupProps {
  icons: Array<{
    icon: LucideIcon | React.ComponentType<{ className?: string }>;
    onClick?: () => void;
    'aria-label'?: string;
    variant?: IconContainerProps['variant'];
    color?: IconContainerProps['color'];
  }>;
  size?: IconContainerProps['size'];
  spacing?: 'tight' | 'normal' | 'loose';
  className?: string;
}

export function IconGroup({ icons, size = 'md', spacing = 'normal', className }: IconGroupProps) {
  const spacingClasses = {
    tight: '-space-x-1',
    normal: 'space-x-2',
    loose: 'space-x-4',
  };

  return (
    <div className={cn('flex', spacingClasses[spacing], className)}>
      {icons.map((iconProps, index) => (
        <IconContainer
          key={index}
          size={size}
          variant={iconProps.variant || 'default'}
          color={iconProps.color || 'default'}
          onClick={iconProps.onClick}
          aria-label={iconProps['aria-label']}
          icon={iconProps.icon}
        />
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ICON WITH BADGE
// ═══════════════════════════════════════════════════════════════════════════════

export interface IconWithBadgeProps extends IconContainerProps {
  badge?: string | number;
  badgeColor?: 'default' | 'success' | 'warning' | 'error';
  showBadge?: boolean;
}

export const IconWithBadge = forwardRef<HTMLDivElement, IconWithBadgeProps>(
  ({ badge, badgeColor = 'default', showBadge = true, ...props }, ref) => {
  
    const badgeColorClasses = {
      default: 'bg-mtu-navy-500 text-white',
      success: 'bg-emerald-500 text-white',
      warning: 'bg-amber-500 text-white',
      error: 'bg-red-500 text-white',
    };

    return (
      <div className="relative">
        <IconContainer ref={ref} {...props} />
        {showBadge && badge && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className={cn(
              'absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full flex items-center justify-center text-xs font-semibold shadow-sm',
              badgeColorClasses[badgeColor]
            )}
          >
            {typeof badge === 'number' && badge > 99 ? '99+' : badge}
          </motion.div>
        )}
      </div>
    );
  }
);

IconWithBadge.displayName = 'IconWithBadge';

// ═══════════════════════════════════════════════════════════════════════════════
// PRESETS
// ═══════════════════════════════════════════════════════════════════════════════

export const createIconPreset = (
  icon: LucideIcon,
  defaultProps: Partial<IconContainerProps> = {}
) => {
  
  return forwardRef<HTMLDivElement, Omit<IconContainerProps, 'icon'>>((props, ref) => (
    <IconContainer ref={ref} icon={icon} {...defaultProps} {...props} />
  )) as React.ForwardRefExoticComponent<Omit<IconContainerProps, 'icon'> & React.RefAttributes<HTMLDivElement>>;
};

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export default Icon;
export { iconVariants, iconContainerVariants, animatedIconVariants };

