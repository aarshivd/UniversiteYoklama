'use client';

import { forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const skeletonVariants = cva(
  [
    'animate-pulse',
    'bg-gradient-to-r',
    'from-mtu-gray-200 via-mtu-gray-100 to-mtu-gray-200',
    'dark:from-mtu-navy-700 dark:via-mtu-navy-600 dark:to-mtu-navy-700',
    'relative overflow-hidden',
  ].join(' '),
  {
    variants: {
      variant: {
        default: '',
        glass: [
          'backdrop-blur-sm',
          'bg-white/20 dark:bg-mtu-navy-900/30',
          'border border-white/20 dark:border-white/10',
        ],
        card: [
          'backdrop-blur-md',
          'bg-white/10 dark:bg-mtu-navy-900/20',
          'border border-white/15 dark:border-white/5',
          'rounded-2xl',
        ],
      },
      shape: {
        rectangle: 'rounded-lg',
        circle: 'rounded-full',
        text: 'rounded',
      },
      size: {
        xs: 'h-2',
        sm: 'h-3',
        md: 'h-4',
        lg: 'h-6',
        xl: 'h-8',
        '2xl': 'h-12',
        '3xl': 'h-16',
        '4xl': 'h-20',
      },
      animation: {
        pulse: 'animate-pulse',
        wave: [
          'before:absolute before:inset-0 before:-translate-x-full',
          'before:bg-gradient-to-r before:from-transparent',
          'before:via-white/60 dark:before:via-white/20',
          'before:to-transparent',
          'before:animate-[shimmer_1.5s_ease-in-out_infinite]',
        ],
        glow: [
          'animate-pulse',
          'shadow-lg',
          'shadow-mtu-turquoise-500/20',
        ],
      },
    },
    defaultVariants: {
      variant: 'default',
      shape: 'rectangle',
      size: 'md',
      animation: 'pulse',
    },
  }
);

export interface SkeletonProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style'>,
    VariantProps<typeof skeletonVariants> {
  width?: string | number;
  height?: string | number;
  count?: number;
  inline?: boolean;
}

const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  ({
    variant,
    shape,
    size,
    animation,
    width,
    height,
    count = 1,
    inline = false,
    className,
    ...props
  }, ref) => {
    const widthClass = width
      ? typeof width === 'number'
        ? `w-[${width}px]`
        : `w-[${width}]`
      : '';

    const heightClass = height
      ? typeof height === 'number'
        ? `h-[${height}px]`
        : `h-[${height}]`
      : '';

    const skeletonClass = cn(
      skeletonVariants({ variant, shape, size, animation }),
      className
    );

    if (count > 1) {
      return (
        <div className={cn('space-y-2', inline && 'flex space-x-2 space-y-0')}>
          {Array.from({ length: count }).map((_, index) => (
            <div
              key={index}
              ref={ref}
              className={cn(skeletonClass, widthClass, heightClass)}
              {...props}
            />
          ))}
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className={cn(skeletonClass, widthClass, heightClass)}
        {...props}
      />
    );
  }
);

Skeleton.displayName = 'Skeleton';

// Text Skeleton - Metin satırları için optimize edilmiş
export interface TextSkeletonProps extends Omit<SkeletonProps, 'shape' | 'size'> {
  lines?: number;
  lineHeight?: 'tight' | 'normal' | 'relaxed';
}

export const TextSkeleton = forwardRef<HTMLDivElement, TextSkeletonProps>(
  ({ lines = 1, lineHeight = 'normal', className, ...props }, ref) => {
    const lineHeightClass = {
      tight: 'space-y-1',
      normal: 'space-y-2',
      relaxed: 'space-y-3',
    };

    if (lines === 1) {
      return (
        <Skeleton
          ref={ref}
          shape="text"
          size="md"
          className={cn('w-full max-w-sm', className)}
          {...props}
        />
      );
    }

    const lineWidths = ['w-full', 'w-4/5', 'w-3/4', 'w-2/3', 'w-1/2'];

    return (
      <div className={cn(lineHeightClass[lineHeight], className)}>
        {Array.from({ length: lines }).map((_, index) => (
          <Skeleton
            key={index}
            shape="text"
            size="md"
            className={cn(
              lineWidths[index % lineWidths.length],
              'block'
            )}
            {...props}
          />
        ))}
      </div>
    );
  }
);

TextSkeleton.displayName = 'TextSkeleton';

// Avatar Skeleton
export interface AvatarSkeletonProps extends Omit<SkeletonProps, 'shape'> {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

export const AvatarSkeleton = forwardRef<HTMLDivElement, AvatarSkeletonProps>(
  ({ size = 'md', className, ...props }, ref) => {
    const sizeMap = {
      xs: 'w-6 h-6',
      sm: 'w-8 h-8',
      md: 'w-10 h-10',
      lg: 'w-12 h-12',
      xl: 'w-16 h-16',
    };

    return (
      <Skeleton
        ref={ref}
        shape="circle"
        className={cn(sizeMap[size], className)}
        {...props}
      />
    );
  }
);

AvatarSkeleton.displayName = 'AvatarSkeleton';

// Card Skeleton - Kart yapısı için
export interface CardSkeletonProps extends Omit<SkeletonProps, 'shape' | 'variant'> {
  showHeader?: boolean;
  showContent?: boolean;
  showFooter?: boolean;
}

export const CardSkeleton = forwardRef<HTMLDivElement, CardSkeletonProps>(
  ({ showHeader = true, showContent = true, showFooter = false, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'p-6 space-y-4 rounded-2xl',
          'bg-white/80 dark:bg-mtu-navy-900/80',
          'backdrop-blur-sm border border-white/20 dark:border-white/10',
          className
        )}
        {...props}
      >
        {showHeader && (
          <div className="flex items-center space-x-3">
            <AvatarSkeleton size="md" />
            <div className="space-y-2 flex-1">
              <Skeleton shape="text" size="sm" className="w-1/3" />
              <Skeleton shape="text" size="xs" className="w-1/4" />
            </div>
          </div>
        )}

        {showContent && (
          <div className="space-y-3">
            <Skeleton shape="text" size="lg" className="w-full" />
            <Skeleton shape="text" size="md" className="w-5/6" />
            <Skeleton shape="text" size="md" className="w-4/5" />
          </div>
        )}

        {showFooter && (
          <div className="flex justify-between items-center pt-2">
            <Skeleton shape="text" size="sm" className="w-1/4" />
            <Skeleton shape="rectangle" size="sm" className="w-16 h-8 rounded-lg" />
          </div>
        )}
      </div>
    );
  }
);

CardSkeleton.displayName = 'CardSkeleton';

// Table Skeleton - Tablo için
export interface TableSkeletonProps extends Omit<SkeletonProps, 'shape' | 'variant'> {
  rows?: number;
  columns?: number;
  header?: boolean;
}

export const TableSkeleton = forwardRef<HTMLDivElement, TableSkeletonProps>(
  ({ rows = 5, columns = 4, header = true, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'space-y-3 rounded-xl overflow-hidden',
          'bg-white/80 dark:bg-mtu-navy-900/80',
          'backdrop-blur-sm border border-white/20 dark:border-white/10',
          className
        )}
        {...props}
      >
        {header && (
          <div className="flex space-x-4 p-4 border-b border-white/10 dark:border-white/5">
            {Array.from({ length: columns }).map((_, index) => (
              <Skeleton
                key={index}
                shape="text"
                size="sm"
                className="flex-1"
              />
            ))}
          </div>
        )}

        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={rowIndex}
            className="flex space-x-4 p-4 border-b border-white/5 dark:border-white/3 last:border-b-0"
          >
            {Array.from({ length: columns }).map((_, colIndex) => (
              <Skeleton
                key={colIndex}
                shape="text"
                size="sm"
                className="flex-1"
              />
            ))}
          </div>
        ))}
      </div>
    );
  }
);

TableSkeleton.displayName = 'TableSkeleton';

export { Skeleton, skeletonVariants };
