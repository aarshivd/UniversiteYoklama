'use client';

import { forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';

const dividerVariants = cva(
  'relative flex items-center',
  {
    variants: {
      variant: {
        default: 'border-mtu-gray-200 dark:border-mtu-navy-700',
        subtle: 'border-mtu-gray-100 dark:border-mtu-navy-800',
        strong: 'border-mtu-gray-300 dark:border-mtu-navy-600',
        glass: 'border-white/20 dark:border-white/10 backdrop-blur-sm',
        gradient: 'border-transparent bg-gradient-to-r',
        animated: 'border-transparent bg-gradient-to-r animate-pulse',
      },
      orientation: {
        horizontal: 'w-full border-t',
        vertical: 'h-full border-l',
      },
      thickness: {
        thin: '',
        medium: 'border-2',
        thick: 'border-4',
        xthick: 'border-8',
      },
    },
    compoundVariants: [
      // Gradient variants
      {
        variant: 'gradient',
        className: 'from-mtu-turquoise-500 via-mtu-gold-500 to-mtu-orange-500',
      },
      {
        variant: 'animated',
        className: 'from-mtu-turquoise-400 via-mtu-turquoise-500 to-mtu-turquoise-400 bg-[length:200%_100%] animate-[shimmer_2s_ease-in-out_infinite]',
      },
      // Orientation specific styles
      {
        orientation: 'horizontal',
        thickness: 'thin',
        className: 'border-t',
      },
      {
        orientation: 'horizontal',
        thickness: 'medium',
        className: 'border-t-2',
      },
      {
        orientation: 'horizontal',
        thickness: 'thick',
        className: 'border-t-4',
      },
      {
        orientation: 'horizontal',
        thickness: 'xthick',
        className: 'border-t-8',
      },
      {
        orientation: 'vertical',
        thickness: 'thin',
        className: 'border-l',
      },
      {
        orientation: 'vertical',
        thickness: 'medium',
        className: 'border-l-2',
      },
      {
        orientation: 'vertical',
        thickness: 'thick',
        className: 'border-l-4',
      },
      {
        orientation: 'vertical',
        thickness: 'xthick',
        className: 'border-l-8',
      },
    ],
    defaultVariants: {
      variant: 'default',
      orientation: 'horizontal',
      thickness: 'thin',
    },
  }
);

export interface DividerProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof dividerVariants> {
  children?: React.ReactNode;
  icon?: React.ReactNode;
  label?: string | React.ReactNode;
  labelPosition?: 'start' | 'center' | 'end';
  animated?: boolean;
  glow?: boolean;
  className?: string;
  labelClassName?: string;
}

const Divider = forwardRef<HTMLDivElement, DividerProps>(
  ({
    variant = 'default',
    orientation = 'horizontal',
    thickness = 'thin',
    children,
    icon,
    label,
    labelPosition = 'center',
    animated = false,
    glow = false,
    className,
    labelClassName,
    ...props
  }, ref) => {
    const hasContent = children || icon || label;
    const isHorizontal = orientation === 'horizontal';

    // Glow effect için shadow hesapla
    const glowShadow = glow ? {
      boxShadow: variant === 'gradient' || variant === 'animated'
        ? '0 0 20px rgba(18, 167, 205, 0.3)'
        : '0 0 10px rgba(38, 47, 89, 0.2)',
    } : {};

    const dividerElement = (
      <div
        ref={ref}
        className={cn(
          dividerVariants({ variant, orientation, thickness }),
          glow && 'shadow-lg',
          animated && 'animate-pulse',
          className
        )}
        style={glow ? glowShadow : undefined}
        {...props}
      />
    );

    if (!hasContent) {
      return dividerElement;
    }

    // Content ile divider
    const labelElement = label && (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className={cn(
          'flex items-center gap-2 px-3 py-1',
          'bg-white dark:bg-mtu-navy-900',
          'rounded-full',
          'text-sm font-medium',
          'text-mtu-navy-700 dark:text-mtu-gray-200',
          'border border-mtu-gray-200 dark:border-mtu-navy-700',
          'shadow-sm',
          glow && 'shadow-md',
          labelClassName
        )}
      >
        {icon && (
          <span className="text-mtu-turquoise-500">
            {icon}
          </span>
        )}
        <span>{label}</span>
        {children}
      </motion.div>
    );

    const flexDirection = isHorizontal ? 'flex-row' : 'flex-col';
    const flexAlign = isHorizontal ? 'items-center' : 'items-center';
    const positionClasses = {
      start: isHorizontal ? 'justify-start' : 'justify-start',
      center: 'justify-center',
      end: isHorizontal ? 'justify-end' : 'justify-end',
    };

    return (
      <div className={cn('flex', flexDirection, flexAlign, positionClasses[labelPosition])}>
        {labelPosition === 'start' && labelElement}
        {dividerElement}
        {labelPosition === 'center' && labelElement}
        {dividerElement}
        {labelPosition === 'end' && labelElement}
      </div>
    );
  }
);

Divider.displayName = 'Divider';

// Preset Divider'lar - sık kullanılan kombinasyonlar için
export const DividerWithText = forwardRef<
  HTMLDivElement,
  Omit<DividerProps, 'children' | 'icon'> & { text: string | React.ReactNode }
>(({ text, ...props }, ref) => (
  <Divider ref={ref} {...props}>
    {text}
  </Divider>
));

DividerWithText.displayName = 'DividerWithText';

export const DividerWithIcon = forwardRef<
  HTMLDivElement,
  Omit<DividerProps, 'children' | 'label'> & { icon: React.ReactNode; text?: string }
>(({ icon, text, ...props }, ref) => (
  <Divider ref={ref} icon={icon} label={text} {...props} />
));

DividerWithIcon.displayName = 'DividerWithIcon';

// Özel animasyonlu divider'lar
export const AnimatedDivider = forwardRef<
  HTMLDivElement,
  Omit<DividerProps, 'variant' | 'animated'>
>((props, ref) => (
  <Divider
    ref={ref}
    variant="animated"
    animated
    {...props}
  />
));

AnimatedDivider.displayName = 'AnimatedDivider';

export const GradientDivider = forwardRef<
  HTMLDivElement,
  Omit<DividerProps, 'variant'>
>((props, ref) => (
  <Divider
    ref={ref}
    variant="gradient"
    glow
    {...props}
  />
));

GradientDivider.displayName = 'GradientDivider';

export const GlassDivider = forwardRef<
  HTMLDivElement,
  Omit<DividerProps, 'variant'>
>((props, ref) => (
  <Divider
    ref={ref}
    variant="glass"
    {...props}
  />
));

GlassDivider.displayName = 'GlassDivider';

// Vertical divider için özel component
export const VerticalDivider = forwardRef<
  HTMLDivElement,
  Omit<DividerProps, 'orientation'>
>((props, ref) => (
  <Divider
    ref={ref}
    orientation="vertical"
    {...props}
  />
));

VerticalDivider.displayName = 'VerticalDivider';

export { dividerVariants };
