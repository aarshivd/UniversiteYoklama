'use client';


import { forwardRef, useState, useRef, useCallback, createElement, isValidElement } from 'react';
import type { ReactNode, MouseEvent } from 'react';
import { motion, type HTMLMotionProps, AnimatePresence } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeSpringTransition } from '@/utils/motion';

const buttonVariants = cva(
  [
    'relative inline-flex items-center justify-center gap-2',
    'font-semibold rounded-xl',
    'transition-all duration-200 ease-out',
    'focus:outline-none focus:ring-2 focus:ring-offset-2',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
    'select-none overflow-hidden',
  ].join(' '),
  {
    variants: {
      variant: {
        // MTÜ Navy - Primary (Gradient)
        primary: [
          'bg-gradient-to-r from-mtu-navy-500 to-mtu-navy-700 text-white',
          'hover:from-mtu-navy-600 hover:to-mtu-navy-800',
          'active:from-mtu-navy-700 active:to-mtu-navy-900',
          'focus:ring-mtu-navy-500 focus:ring-offset-white',
          'shadow-lg shadow-mtu-navy-600/30',
          'hover:shadow-xl hover:shadow-mtu-navy-600/40',
          'dark:shadow-mtu-navy-900/50',
        ].join(' '),

        // MTÜ Turquoise - Secondary (Gradient + Glow)
        secondary: [
          'bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600 text-white',
          'hover:from-mtu-turquoise-500 hover:to-mtu-turquoise-700',
          'active:from-mtu-turquoise-600 active:to-mtu-turquoise-800',
          'focus:ring-mtu-turquoise-500',
          'shadow-lg shadow-mtu-turquoise-500/30',
          'hover:shadow-xl hover:shadow-mtu-turquoise-500/40',
          'hover:glow-turquoise',
        ].join(' '),

        // MTÜ Turquoise - Standalone CTA (Gradient + Glow)
        turquoise: [
          'bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600 text-white',
          'hover:from-mtu-turquoise-500 hover:to-mtu-turquoise-700',
          'active:from-mtu-turquoise-600 active:to-mtu-turquoise-800',
          'focus:ring-mtu-turquoise-500',
          'shadow-lg shadow-mtu-turquoise-500/30',
          'hover:shadow-xl hover:shadow-mtu-turquoise-500/40',
          'hover:glow-turquoise',
        ].join(' '),

        // MTÜ Orange - CTA/Action (Gradient + Glow)
        action: [
          'bg-gradient-to-r from-mtu-orange-400 to-mtu-orange-600 text-white',
          'hover:from-mtu-orange-500 hover:to-mtu-orange-700',
          'active:from-mtu-orange-600 active:to-mtu-orange-800',
          'focus:ring-mtu-orange-500',
          'shadow-lg shadow-mtu-orange-500/30',
          'hover:shadow-xl hover:shadow-mtu-orange-500/40',
          'hover:glow-orange',
        ].join(' '),

        // MTÜ Gold - Premium
        premium: [
          'bg-gradient-to-r from-mtu-gold-400 via-mtu-gold-500 to-mtu-gold-400',
          'bg-[length:200%_100%]',
          'text-mtu-navy-900',
          'hover:animate-shimmer',
          'focus:ring-mtu-gold-500',
          'shadow-lg shadow-mtu-gold-500/30',
          'hover:shadow-xl hover:shadow-mtu-gold-500/50',
          'border border-mtu-gold-600/20',
        ].join(' '),

        // Glass - Dark background için
        glass: [
          'backdrop-blur-lg',
          'bg-white/10 dark:bg-white/5',
          'text-white',
          'border border-white/20',
          'hover:bg-white/20 dark:hover:bg-white/10',
          'active:bg-white/30 dark:active:bg-white/15',
          'focus:ring-white/50',
          'shadow-lg shadow-black/10',
        ].join(' '),

        // Glass Light - Light background için
        'glass-light': [
          'backdrop-blur-md',
          'bg-white/80 dark:bg-mtu-navy-900/80',
          'text-mtu-navy-900 dark:text-white',
          'border border-mtu-gray-200/50 dark:border-white/10',
          'hover:bg-white/90 dark:hover:bg-mtu-navy-900/90',
          'focus:ring-mtu-turquoise-500',
          'shadow-lg shadow-mtu-navy-500/10',
        ].join(' '),

        // Gradient (Turquoise → Navy, güçlendirilmiş)
        gradient: [
          'bg-gradient-to-r from-mtu-turquoise-400 via-mtu-turquoise-500 to-mtu-navy-600',
          'text-white',
          'hover:from-mtu-turquoise-500 hover:via-mtu-turquoise-600 hover:to-mtu-navy-700',
          'focus:ring-mtu-turquoise-500',
          'shadow-lg shadow-mtu-turquoise-500/30',
          'hover:shadow-xl hover:glow-turquoise',
        ].join(' '),

        // Outline - Navy (Glass efektli)
        outline: [
          'border border-mtu-navy-200 dark:border-mtu-navy-500',
          'text-mtu-navy-700 dark:text-mtu-navy-200',
          'bg-white/60 dark:bg-white/5 backdrop-blur-sm',
          'hover:bg-mtu-navy-50 dark:hover:bg-mtu-navy-800/50',
          'hover:border-mtu-navy-300 dark:hover:border-mtu-navy-400',
          'active:bg-mtu-navy-100 dark:active:bg-mtu-navy-800',
          'focus:ring-mtu-navy-500',
          'shadow-sm hover:shadow-md',
        ].join(' '),

        // Outline - Turquoise (Glass efektli)
        'outline-turquoise': [
          'border border-mtu-turquoise-300 dark:border-mtu-turquoise-600',
          'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
          'bg-white/60 dark:bg-white/5 backdrop-blur-sm',
          'hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-turquoise-900/20',
          'hover:border-mtu-turquoise-400 dark:hover:border-mtu-turquoise-500',
          'active:bg-mtu-turquoise-100 dark:active:bg-mtu-turquoise-900/30',
          'focus:ring-mtu-turquoise-500',
          'shadow-sm hover:shadow-md',
        ].join(' '),

        // Ghost - Minimal (iyileştirilmiş hover)
        ghost: [
          'text-mtu-navy-600 dark:text-mtu-gray-300 bg-transparent',
          'hover:bg-mtu-navy-100/70 dark:hover:bg-white/10',
          'active:bg-mtu-navy-200/70 dark:active:bg-white/15',
          'focus:ring-mtu-navy-500',
        ].join(' '),

        // Danger (Gradient + Glow)
        danger: [
          'bg-gradient-to-r from-mtu-orange-400 to-mtu-orange-600 text-white',
          'hover:from-mtu-orange-500 hover:to-mtu-orange-700',
          'active:from-mtu-orange-600 active:to-mtu-orange-800',
          'focus:ring-mtu-orange-500',
          'shadow-lg shadow-mtu-orange-500/30',
          'hover:shadow-xl hover:shadow-mtu-orange-500/40',
          'hover:glow-orange',
        ].join(' '),

        // Success (Gradient + Glow)
        success: [
          'bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600 text-white',
          'hover:from-mtu-turquoise-500 hover:to-mtu-turquoise-700',
          'active:from-mtu-turquoise-600 active:to-mtu-turquoise-800',
          'focus:ring-mtu-turquoise-500',
          'shadow-lg shadow-mtu-turquoise-500/30',
          'hover:shadow-xl hover:shadow-mtu-turquoise-500/40',
          'hover:glow-turquoise',
        ].join(' '),

        // Link style
        link: [
          'text-mtu-turquoise-600 underline-offset-4',
          'hover:underline hover:text-mtu-turquoise-700',
          'focus:ring-mtu-turquoise-500',
          'p-0 h-auto font-medium',
        ].join(' '),
      },
      size: {
        xs: 'h-7 px-2.5 text-xs rounded-lg',
        sm: 'h-9 px-3 text-sm',
        md: 'h-10 px-4 text-sm',
        lg: 'h-11 px-5 text-base',
        xl: 'h-12 px-6 text-base',
        '2xl': 'h-14 px-8 text-lg rounded-2xl',
        icon: 'h-10 w-10 p-0',
        'icon-sm': 'h-8 w-8 p-0 rounded-lg',
        'icon-lg': 'h-12 w-12 p-0',
        'icon-xl': 'h-14 w-14 p-0 rounded-2xl',
      },
      fullWidth: {
        true: 'w-full',
      },
      glow: {
        true: '',
        false: '',
      },
    },
    compoundVariants: [
      // Glow effects for specific variants
      {
        variant: 'primary',
        glow: true,
        className: 'shadow-xl shadow-mtu-navy-600/50 hover:shadow-2xl hover:shadow-mtu-navy-600/60',
      },
      {
        variant: 'secondary',
        glow: true,
        className: 'shadow-xl shadow-mtu-turquoise-500/50 hover:shadow-2xl hover:shadow-mtu-turquoise-500/60',
      },
      {
        variant: 'turquoise',
        glow: true,
        className: 'shadow-xl shadow-mtu-turquoise-500/50 hover:shadow-2xl hover:shadow-mtu-turquoise-500/60',
      },
      {
        variant: 'action',
        glow: true,
        className: 'shadow-xl shadow-mtu-orange-500/50 hover:shadow-2xl hover:shadow-mtu-orange-500/60',
      },
      {
        variant: 'premium',
        glow: true,
        className: 'shadow-xl shadow-mtu-gold-500/50 hover:shadow-2xl hover:shadow-mtu-gold-500/60',
      },
    ],
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      glow: false,
    },
  }
);

export interface ButtonProps
  extends Omit<HTMLMotionProps<'button'>, 'children'>,
    VariantProps<typeof buttonVariants> {
  children: ReactNode;
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: ReactNode | LucideIcon;
  rightIcon?: ReactNode | LucideIcon;
  iconSpacing?: 'tight' | 'normal' | 'wide';
  ripple?: boolean;
}

// Ripple Effect Component
const RippleEffect = ({ x, y }: { x: number; y: number }) => (
  <motion.span
    className="absolute bg-white/30 rounded-full pointer-events-none"
    style={{ left: x, top: y, x: '-50%', y: '-50%' }}
    initial={{ width: 0, height: 0, opacity: 0.5 }}
    animate={{ width: 300, height: 300, opacity: 0 }}
    transition={{ duration: 0.6, ease: 'easeOut' }}
  />
);

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant,
      size,
      fullWidth,
      glow,
      isLoading = false,
      loadingText,
      leftIcon,
      rightIcon,
      iconSpacing = 'normal',
      ripple = true,
      className,
      disabled,
      onClick,
      ...props
    },
    ref
  ) => {
  
    // Accessibility: Reduced motion support
    const reducedMotion = usePrefersReducedMotion();
    const springTransition = safeSpringTransition(reducedMotion);

    const [ripples, setRipples] = useState<{ x: number; y: number; id: number }[]>([]);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const mergedRef = useCallback(
      (instance: HTMLButtonElement | null) => {
  
        if (ref) {
          if (typeof ref === 'function') ref(instance);
          else ref.current = instance;
        }
        buttonRef.current = instance;
      },
      [ref]
    );

    const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
  
      // Only show ripple if reduced motion is not preferred
      if (ripple && !reducedMotion && !disabled && !isLoading && buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const id = Date.now();

        setRipples(prev => [...prev, { x, y, id }]);
        setTimeout(() => {
  
          setRipples(prev => prev.filter(r => r.id !== id));
        }, 600);
      }

      onClick?.(e);
    };

    const iconSpacingClasses = {
      tight: 'gap-1',
      normal: 'gap-2',
      wide: 'gap-3',
    };

    // Render icons - check if already a React element, otherwise create one
    const LeftIconComponent = leftIcon && (
      isValidElement(leftIcon)
        ? leftIcon
        : createElement(leftIcon as LucideIcon, { className: 'h-4 w-4' })
    );

    const RightIconComponent = rightIcon && (
      isValidElement(rightIcon)
        ? rightIcon
        : createElement(rightIcon as LucideIcon, { className: 'h-4 w-4' })
    );

    return (
      <motion.button
        ref={mergedRef}
        type="button"
        whileHover={reducedMotion ? undefined : {
          scale: disabled || isLoading ? 1 : 1.02,
          y: disabled || isLoading ? 0 : -2,
        }}
        whileTap={reducedMotion ? undefined : {
          scale: disabled || isLoading ? 1 : 0.98,
        }}
        transition={springTransition}
        className={cn(
          buttonVariants({ variant, size, fullWidth, glow }),
          iconSpacingClasses[iconSpacing],
          className
        )}
        disabled={disabled || isLoading}
        onClick={handleClick}
        {...props}
      >
        {/* Ripple effects */}
        <AnimatePresence>
          {ripples.map(({ x, y, id }) => (
            <RippleEffect key={id} x={x} y={y} />
          ))}
        </AnimatePresence>

        {/* Loading overlay */}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/10 dark:bg-white/10 backdrop-blur-[2px] rounded-xl"
            />
          )}
        </AnimatePresence>

        {/* Button content */}
        <span className="relative flex items-center justify-center gap-2">
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {loadingText && <span>{loadingText}</span>}
            </>
          ) : (
            <>
              {LeftIconComponent}
              <span>{children}</span>
              {RightIconComponent}
            </>
          )}
        </span>

        {/* Gradient shine effect for premium/glass variants */}
        {(variant === 'premium' || variant === 'glass') && !isLoading && !reducedMotion && (
          <motion.div
            className="absolute inset-0 opacity-0 hover:opacity-100 pointer-events-none"
            style={{
              background: 'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.3) 50%, transparent 60%)',
              backgroundSize: '200% 200%',
            }}
            animate={{
              backgroundPosition: ['200% 0%', '-200% 0%'],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        )}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';

// IconButton component
export interface IconButtonProps extends Omit<ButtonProps, 'children' | 'leftIcon' | 'rightIcon'> {
  icon: ReactNode | LucideIcon;
  'aria-label': string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ icon, size = 'icon', ...props }, ref) => {
  
    const IconComponent = typeof icon === 'function'
      ? createElement(icon as LucideIcon, {
          className: size === 'icon-sm' ? 'h-4 w-4' : size === 'icon-xl' ? 'h-6 w-6' : 'h-5 w-5'
        })
      : icon;

    return (
      <Button ref={ref} size={size} {...props}>
        {IconComponent}
      </Button>
    );
  }
);

IconButton.displayName = 'IconButton';

// ButtonGroup component
export interface ButtonGroupProps {
  children: ReactNode;
  variant?: 'separate' | 'connected';
  className?: string;
}

export function ButtonGroup({ children, variant = 'separate', className }: ButtonGroupProps) {
  const classes = variant === 'connected'
    ? '[&>*:not(:first-child)]:rounded-l-none [&>*:not(:last-child)]:rounded-r-none [&>*:not(:last-child)]:border-r-0'
    : 'gap-2';

  return (
    <div className={cn('inline-flex items-center', classes, className)}>
      {children}
    </div>
  );
}

export { buttonVariants };
