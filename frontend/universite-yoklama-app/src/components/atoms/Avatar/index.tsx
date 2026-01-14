'use client';

import React, { forwardRef, useState } from 'react';
import { User } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';
import { getInitials } from '@/utils/formatters';

export interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'square';
  status?: 'online' | 'offline' | 'away' | 'busy';
  showStatus?: boolean;
  className?: string;
  animate?: boolean;
  glassmorphism?: boolean;
}

const sizeClasses = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg',
};

const statusSizeClasses = {
  xs: 'w-1.5 h-1.5',
  sm: 'w-2 h-2',
  md: 'w-2.5 h-2.5',
  lg: 'w-3 h-3',
  xl: 'w-4 h-4',
};

const statusColorClasses = {
  online: 'bg-emerald-500',
  offline: 'bg-mtu-gray-400',
  away: 'bg-amber-500',
  busy: 'bg-red-500',
};

// Generate consistent color based on name
function getAvatarColor(name: string): string {
  const colors = [
    'bg-mtu-turquoise-500',
    'bg-mtu-navy-500',
    'bg-mtu-gold-500',
    'bg-mtu-orange-500',
    'bg-emerald-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-indigo-500',
  ];

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }

  return colors[Math.abs(hash) % colors.length] ?? 'bg-mtu-turquoise-500';
}

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  (
    {
      src,
      name = '',
      size = 'md',
      shape = 'circle',
      status,
      showStatus = false,
      className,
      animate = false,
      glassmorphism = false,
    },
    ref
  ) => {
    const [imageError, setImageError] = useState(false);
    const initials = getInitials(name);
    const bgColor = getAvatarColor(name);

    const avatarVariants = {
      initial: { scale: 0.8, opacity: 0 },
      animate: { scale: 1, opacity: 1 },
      hover: { scale: 1.05 },
      tap: { scale: 0.95 },
    };

    const AvatarComponent = animate ? motion.div : 'div';

    return (
      <AvatarComponent
        ref={ref}
        className={cn(
          'relative inline-flex items-center justify-center shrink-0',
          'font-semibold text-white',
          sizeClasses[size],
          shape === 'circle' ? 'rounded-full' : 'rounded-lg',
          !src || imageError ? bgColor : '',
          glassmorphism && 'backdrop-blur-md bg-white/10 dark:bg-white/5 border border-white/20 dark:border-white/10',
          className
        )}
        variants={animate ? avatarVariants : undefined}
        initial={animate ? 'initial' : undefined}
        animate={animate ? 'animate' : undefined}
        whileHover={animate ? 'hover' : undefined}
        whileTap={animate ? 'tap' : undefined}
        transition={{ duration: 0.2 }}
        aria-label={name ? `${name} avatar` : 'User avatar'}
        role="img"
      >
        {src && !imageError ? (
          <img
            src={src}
            alt={name || 'User avatar'}
            onError={() => setImageError(true)}
            className={cn(
              'w-full h-full object-cover',
              shape === 'circle' ? 'rounded-full' : 'rounded-lg'
            )}
          />
        ) : initials ? (
          <span className="select-none" aria-hidden="true">{initials}</span>
        ) : (
          <User className="w-1/2 h-1/2" aria-hidden="true" />
        )}

        {/* Status Indicator */}
        {showStatus && status && (
          <motion.span
            className={cn(
              'absolute bottom-0 right-0 rounded-full ring-2 ring-white dark:ring-mtu-navy-900',
              statusSizeClasses[size],
              statusColorClasses[status]
            )}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.1 }}
            aria-label={`Status: ${status}`}
          />
        )}
      </AvatarComponent>
    );
  }
);

Avatar.displayName = 'Avatar';

// Avatar Group
export interface AvatarGroupProps {
  children: React.ReactNode;
  max?: number;
  size?: AvatarProps['size'];
  className?: string;
  animate?: boolean;
  glassmorphism?: boolean;
}

export function AvatarGroup({ children, max = 4, size = 'md', className, animate = false, glassmorphism = false }: AvatarGroupProps) {
  const childArray = React.Children.toArray(children);
  const visibleChildren = childArray.slice(0, max);
  const remainingCount = childArray.length - max;

  const groupVariants = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
  };

  const itemVariants = {
    initial: { scale: 0.8, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
  };

  const GroupComponent = animate ? motion.div : 'div';
  const ItemComponent = animate ? motion.div : 'div';

  return (
    <GroupComponent
      className={cn('flex -space-x-2', className)}
      variants={animate ? groupVariants : undefined}
      initial={animate ? 'initial' : undefined}
      animate={animate ? 'animate' : undefined}
      transition={{ staggerChildren: 0.1 }}
    >
      {visibleChildren.map((child, index) => (
        <ItemComponent
          key={index}
          className={cn(
            'ring-2 ring-white dark:ring-mtu-navy-900 rounded-full',
            glassmorphism && 'backdrop-blur-md bg-white/10 dark:bg-white/5 border border-white/20 dark:border-white/10'
          )}
          variants={animate ? itemVariants : undefined}
        >
          {child}
        </ItemComponent>
      ))}

      {remainingCount > 0 && (
        <ItemComponent
          className={cn(
            'flex items-center justify-center',
            'bg-mtu-gray-200 dark:bg-mtu-navy-700',
            'text-mtu-gray-600 dark:text-mtu-gray-300',
            'font-semibold ring-2 ring-white dark:ring-mtu-navy-900 rounded-full',
            sizeClasses[size],
            glassmorphism && 'backdrop-blur-md bg-white/10 dark:bg-white/5 border border-white/20 dark:border-white/10'
          )}
          variants={animate ? itemVariants : undefined}
          aria-label={`${remainingCount} more users`}
        >
          +{remainingCount}
        </ItemComponent>
      )}
    </GroupComponent>
  );
}
