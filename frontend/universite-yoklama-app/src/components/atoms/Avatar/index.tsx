'use client';

import React, { forwardRef, useState } from 'react';
import { User } from 'lucide-react';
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
    },
    ref
  ) => {
    const [imageError, setImageError] = useState(false);
    const initials = getInitials(name);
    const bgColor = getAvatarColor(name);

    return (
      <div
        ref={ref}
        className={cn(
          'relative inline-flex items-center justify-center shrink-0',
          'font-semibold text-white',
          sizeClasses[size],
          shape === 'circle' ? 'rounded-full' : 'rounded-lg',
          !src || imageError ? bgColor : '',
          className
        )}
      >
        {src && !imageError ? (
          <img
            src={src}
            alt={name}
            onError={() => setImageError(true)}
            className={cn(
              'w-full h-full object-cover',
              shape === 'circle' ? 'rounded-full' : 'rounded-lg'
            )}
          />
        ) : initials ? (
          <span className="select-none">{initials}</span>
        ) : (
          <User className="w-1/2 h-1/2" />
        )}

        {/* Status Indicator */}
        {showStatus && status && (
          <span
            className={cn(
              'absolute bottom-0 right-0 rounded-full ring-2 ring-white dark:ring-mtu-navy-900',
              statusSizeClasses[size],
              statusColorClasses[status]
            )}
          />
        )}
      </div>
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
}

export function AvatarGroup({ children, max = 4, size = 'md', className }: AvatarGroupProps) {
  const childArray = React.Children.toArray(children);
  const visibleChildren = childArray.slice(0, max);
  const remainingCount = childArray.length - max;

  return (
    <div className={cn('flex -space-x-2', className)}>
      {visibleChildren.map((child, index) => (
        <div
          key={index}
          className="ring-2 ring-white dark:ring-mtu-navy-900 rounded-full"
        >
          {child}
        </div>
      ))}

      {remainingCount > 0 && (
        <div
          className={cn(
            'flex items-center justify-center',
            'bg-mtu-gray-200 dark:bg-mtu-navy-700',
            'text-mtu-gray-600 dark:text-mtu-gray-300',
            'font-semibold ring-2 ring-white dark:ring-mtu-navy-900 rounded-full',
            sizeClasses[size]
          )}
        >
          +{remainingCount}
        </div>
      )}
    </div>
  );
}
