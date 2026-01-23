'use client';

import { forwardRef, useState } from 'react';
import { motion } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { User, MoreVertical } from 'lucide-react';
import { cn } from '@/utils/cn';
import { getInitials as getFormatterInitials } from '@/utils/formatters';

import { Avatar } from '../../atoms/Avatar';
import { Icon } from '../../atoms/Icon';
import { GlassCard } from '../GlassCard';

const userAvatarVariants = cva('relative inline-flex items-center', {
  variants: {
    size: {
      sm: 'w-8 h-8',
      md: 'w-10 h-10',
      lg: 'w-12 h-12',
      xl: 'w-16 h-16',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

export interface UserStatus {
  online?: boolean;
  away?: boolean;
  busy?: boolean;
  offline?: boolean;
}

export interface UserAvatarProps extends VariantProps<typeof userAvatarVariants> {
  src?: string;
  alt?: string;
  name?: string;
  email?: string;
  status?: UserStatus;
  showMenu?: boolean;
  onMenuClick?: () => void;
  className?: string;
  onClick?: () => void;
}

/** Wrapper for getInitials that returns '?' for empty results */
const getInitials = (name?: string): string => {
  if (!name) return '?';
  const initials = getFormatterInitials(name);
  return initials || '?';
};

const getStatusColor = (status?: UserStatus): string => {
  if (status?.online) return 'bg-green-500';
  if (status?.away) return 'bg-yellow-500';
  if (status?.busy) return 'bg-red-500';
  return 'bg-gray-400';
};

export const UserAvatar = forwardRef<HTMLDivElement, UserAvatarProps>(
  (
    {
      src,
      alt,
      name,
      email,
      status,
      showMenu = false,
      onMenuClick,
      size,
      className,
      onClick,
      ...props
    },
    ref
  ) => {
    const [isHovered, setIsHovered] = useState(false);
    const initials = getInitials(name);
    const sizeKey = size ?? 'md';

    return (
      <div
        ref={ref}
        className={cn(userAvatarVariants({ size: sizeKey, className }))}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
        {...props}
      >
        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="relative"
        >
          {src ? (
            <Avatar src={src} name={name || alt || 'User'} size={sizeKey} />
          ) : (
            <div
              className={cn(
                'rounded-full flex items-center justify-center',
                'bg-gradient-to-br from-mtu-navy-500 to-mtu-turquoise-500',
                'text-white font-semibold',
                sizeKey === 'sm' && 'w-8 h-8 text-xs',
                sizeKey === 'md' && 'w-10 h-10 text-sm',
                sizeKey === 'lg' && 'w-12 h-12 text-base',
                sizeKey === 'xl' && 'w-16 h-16 text-lg'
              )}
            >
              {initials === '?' ? (
                <User className="w-1/2 h-1/2" aria-hidden="true" />
              ) : (
                initials
              )}
            </div>
          )}

          {status && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className={cn(
                'absolute bottom-0 right-0 rounded-full border-2 border-white dark:border-gray-900',
                getStatusColor(status),
                size === 'sm' && 'w-2.5 h-2.5',
                size === 'md' && 'w-3 h-3',
                size === 'lg' && 'w-3.5 h-3.5',
                size === 'xl' && 'w-4 h-4'
              )}
            />
          )}

          {showMenu && isHovered && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={(e) => {
                e.stopPropagation();
                onMenuClick?.();
              }}
              className="absolute -bottom-1 -right-1 rounded-full bg-white dark:bg-gray-800 p-1 shadow-lg hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500"
              aria-label="User menu"
            >
              <Icon icon={MoreVertical} size="xs" />
            </motion.button>
          )}
        </motion.div>

        {isHovered && (name || email) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50"
          >
            <GlassCard variant="strong" padding="sm" className="whitespace-nowrap">
              {name && <p className="text-sm font-medium text-gray-900 dark:text-white">{name}</p>}
              {email && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{email}</p>
              )}
            </GlassCard>
          </motion.div>
        )}
      </div>
    );
  }
);

UserAvatar.displayName = 'UserAvatar';

export default UserAvatar;