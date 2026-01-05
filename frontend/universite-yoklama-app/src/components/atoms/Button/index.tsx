import { forwardRef } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2',
    'font-semibold rounded-xl',
    'transition-all duration-200 ease-out',
    'focus:outline-none focus:ring-2 focus:ring-offset-2',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
  ].join(' '),
  {
    variants: {
      variant: {
        // MTÜ Navy - Primary
        primary: [
          'bg-mtu-navy-600 text-white',
          'hover:bg-mtu-navy-700 active:bg-mtu-navy-800',
          'focus:ring-mtu-navy-500 focus:ring-offset-white',
          'shadow-lg shadow-mtu-navy-600/30',
          'hover:shadow-xl hover:shadow-mtu-navy-600/40',
        ].join(' '),

        // MTÜ Turquoise - Secondary
        secondary: [
          'bg-mtu-turquoise-500 text-white',
          'hover:bg-mtu-turquoise-600 active:bg-mtu-turquoise-700',
          'focus:ring-mtu-turquoise-500',
          'shadow-lg shadow-mtu-turquoise-500/30',
          'hover:shadow-xl hover:shadow-mtu-turquoise-500/40',
        ].join(' '),

        // MTÜ Orange - CTA/Action
        action: [
          'bg-mtu-orange-500 text-white',
          'hover:bg-mtu-orange-600 active:bg-mtu-orange-700',
          'focus:ring-mtu-orange-500',
          'shadow-lg shadow-mtu-orange-500/30',
          'hover:shadow-xl hover:shadow-mtu-orange-500/40',
          'hover:glow-orange',
        ].join(' '),

        // MTÜ Gold - Premium
        premium: [
          'bg-gradient-to-r from-mtu-gold-400 to-mtu-gold-500 text-mtu-navy-900',
          'hover:from-mtu-gold-500 hover:to-mtu-gold-600',
          'focus:ring-mtu-gold-500',
          'shadow-lg shadow-mtu-gold-500/30',
          'hover:shadow-xl hover:glow-gold',
        ].join(' '),

        // Outline - Navy
        outline: [
          'border-2 border-mtu-navy-600 text-mtu-navy-600 bg-transparent',
          'hover:bg-mtu-navy-50 active:bg-mtu-navy-100',
          'focus:ring-mtu-navy-500',
          'dark:border-mtu-navy-400 dark:text-mtu-navy-300',
          'dark:hover:bg-mtu-navy-900',
        ].join(' '),

        // Outline - Turquoise
        'outline-turquoise': [
          'border-2 border-mtu-turquoise-500 text-mtu-turquoise-600 bg-transparent',
          'hover:bg-mtu-turquoise-50 active:bg-mtu-turquoise-100',
          'focus:ring-mtu-turquoise-500',
        ].join(' '),

        // Glass - Dark background için
        glass: [
          'glass text-white',
          'hover:bg-white/20 active:bg-white/25',
          'focus:ring-white/50',
          'border border-white/20',
        ].join(' '),

        // Ghost - Minimal
        ghost: [
          'text-mtu-navy-700 bg-transparent',
          'hover:bg-mtu-navy-100 active:bg-mtu-navy-200',
          'focus:ring-mtu-navy-500',
          'dark:text-mtu-gray-200 dark:hover:bg-mtu-navy-800',
        ].join(' '),

        // Danger
        danger: [
          'bg-red-500 text-white',
          'hover:bg-red-600 active:bg-red-700',
          'focus:ring-red-500',
          'shadow-lg shadow-red-500/30',
        ].join(' '),

        // Success
        success: [
          'bg-emerald-500 text-white',
          'hover:bg-emerald-600 active:bg-emerald-700',
          'focus:ring-emerald-500',
          'shadow-lg shadow-emerald-500/30',
        ].join(' '),

        // Link style
        link: [
          'text-mtu-turquoise-600 underline-offset-4',
          'hover:underline hover:text-mtu-turquoise-700',
          'focus:ring-mtu-turquoise-500',
          'p-0 h-auto',
        ].join(' '),
      },
      size: {
        xs: 'h-7 px-2.5 text-xs',
        sm: 'h-9 px-3 text-sm',
        md: 'h-10 px-4 text-sm',
        lg: 'h-11 px-5 text-base',
        xl: 'h-12 px-6 text-base',
        '2xl': 'h-14 px-8 text-lg',
        icon: 'h-10 w-10 p-0',
        'icon-sm': 'h-8 w-8 p-0',
        'icon-lg': 'h-12 w-12 p-0',
      },
      fullWidth: {
        true: 'w-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends Omit<HTMLMotionProps<'button'>, 'children'>,
    VariantProps<typeof buttonVariants> {
  children: React.ReactNode;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant,
      size,
      fullWidth,
      isLoading = false,
      leftIcon,
      rightIcon,
      className,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <motion.button
        ref={ref}
        whileHover={{ scale: disabled || isLoading ? 1 : 1.02, y: disabled || isLoading ? 0 : -2 }}
        whileTap={{ scale: disabled || isLoading ? 1 : 0.98 }}
        transition={{ type: 'spring', stiffness: 400, damping: 17 }}
        className={cn(buttonVariants({ variant, size, fullWidth }), className)}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          leftIcon
        )}
        <span>{children}</span>
        {!isLoading && rightIcon}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
export { buttonVariants };
