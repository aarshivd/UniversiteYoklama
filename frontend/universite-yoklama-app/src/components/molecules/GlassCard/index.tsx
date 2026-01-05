import { forwardRef } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const glassCardVariants = cva(
  'rounded-2xl transition-all duration-300',
  {
    variants: {
      variant: {
        default: 'glass-card',
        navy: 'glass-navy',
        light: 'glass-light',
        solid: [
          'bg-white border border-mtu-gray-200 shadow-md',
          'dark:bg-mtu-navy-900 dark:border-mtu-navy-800',
        ].join(' '),
        gradient: [
          'bg-gradient-to-br from-mtu-navy-600 via-mtu-navy-700 to-mtu-navy-800',
          'border border-white/10',
        ].join(' '),
      },
      padding: {
        none: 'p-0',
        sm: 'p-4',
        md: 'p-6',
        lg: 'p-8',
        xl: 'p-10',
      },
      hover: {
        none: '',
        lift: 'hover:-translate-y-1 hover:shadow-xl cursor-pointer',
        scale: 'hover:scale-[1.02] cursor-pointer',
        glow: 'hover:glow-turquoise cursor-pointer',
        'glow-orange': 'hover:glow-orange cursor-pointer',
        'glow-gold': 'hover:glow-gold cursor-pointer',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'md',
      hover: 'none',
    },
  }
);

export interface GlassCardProps
  extends Omit<HTMLMotionProps<'div'>, 'children'>,
    VariantProps<typeof glassCardVariants> {
  children: React.ReactNode;
  as?: 'div' | 'article' | 'section';
}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  ({ variant, padding, hover, className, children, as = 'div', ...props }, ref) => {
    const Component = motion[as];

    return (
      <Component
        ref={ref}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        whileHover={
          hover !== 'none'
            ? {
                scale: hover === 'scale' ? 1.02 : 1,
                y: hover === 'lift' ? -4 : 0,
              }
            : undefined
        }
        className={cn(glassCardVariants({ variant, padding, hover }), className)}
        {...props}
      >
        {children}
      </Component>
    );
  }
);

GlassCard.displayName = 'GlassCard';
export { glassCardVariants };
