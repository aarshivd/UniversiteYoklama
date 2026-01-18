'use client';

import { useState, useRef, useEffect, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Check, X } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/utils/cn';

import { GlassCard } from '../GlassCard';
import { Icon } from '../../atoms/Icon';
import { Badge } from '../../atoms/Badge';
import { Button } from '../../atoms/Button';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error' | 'attendance' | 'excuse';
  timestamp: Date | string;
  read?: boolean;
  href?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export interface NotificationBellProps {
  notifications?: Notification[];
  unreadCount?: number;
  onNotificationClick?: (notification: Notification) => void;
  onMarkAllRead?: () => void;
  onClearAll?: () => void;
  className?: string;
}

export const NotificationBell = forwardRef<HTMLButtonElement, NotificationBellProps>(
  (
    {
      notifications = [],
      unreadCount = 0,
      onNotificationClick,
      onMarkAllRead,
      onClearAll,
      className,
      ...props
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (
          containerRef.current &&
          !containerRef.current.contains(event.target as Node)
        ) {
          setIsOpen(false);
        }
      };

      if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
      }
    }, [isOpen]);

    const handleNotificationClick = (notification: Notification) => {
      onNotificationClick?.(notification);
      setIsOpen(false);
    };

    const unreadNotifications = notifications.filter((n) => !n.read);
    const displayCount = unreadCount || unreadNotifications.length;

    return (
      <div
        ref={containerRef}
        className={cn('relative', className)}
        {...props}
      >
        <button
          ref={ref}
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="relative p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white focus:outline-none focus:ring-2 focus:ring-turquoise-500 rounded-lg transition-colors"
          aria-label="Notifications"
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          <Icon icon={Bell} size="md" />
          {displayCount > 0 && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-1 -right-1"
            >
              <Badge
                variant="error"
                size="sm"
                className="min-w-5 h-5 flex items-center justify-center px-1"
              >
                {displayCount > 99 ? '99+' : displayCount}
              </Badge>
            </motion.div>
          )}
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="absolute top-full right-0 mt-2 z-50 w-80 sm:w-96"
              role="menu"
              aria-label="Notifications menu"
            >
              <GlassCard variant="strong" padding="none" className="max-h-96 overflow-hidden flex flex-col">
                <div className="flex items-center justify-between p-4 border-b border-white/10">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Notifications
                  </h3>
                  <div className="flex items-center gap-2">
                    {onMarkAllRead && unreadNotifications.length > 0 && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={onMarkAllRead}
                        className="text-xs"
                      >
                        Mark all read
                      </Button>
                    )}
                    {onClearAll && notifications.length > 0 && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={onClearAll}
                        className="text-xs"
                      >
                        Clear all
                      </Button>
                    )}
                  </div>
                </div>

                <div className="overflow-y-auto flex-1">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <Icon icon={Bell} size="xl" className="text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        No notifications
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-white/10">
                      {notifications.map((notification, index) => (
                        <motion.button
                          key={notification.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          onClick={() => handleNotificationClick(notification)}
                          className={cn(
                            'w-full text-left p-4 hover:bg-white/10 dark:hover:bg-black/20 transition-colors focus:outline-none focus:bg-white/10 dark:focus:bg-black/20',
                            !notification.read && 'bg-turquoise-500/5'
                          )}
                          role="menuitem"
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                  {notification.title}
                                </p>
                                {!notification.read && (
                                  <div className="w-2 h-2 rounded-full bg-turquoise-500" />
                                )}
                              </div>
                              <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 line-clamp-2">
                                {notification.message}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-500">
                                {format(
                                  typeof notification.timestamp === 'string'
                                    ? new Date(notification.timestamp)
                                    : notification.timestamp,
                                  'MMM dd, HH:mm'
                                )}
                              </p>
                            </div>
                          </div>
                          {notification.action && (
                            <div className="mt-2">
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  notification.action?.onClick();
                                }}
                              >
                                {notification.action.label}
                              </Button>
                            </div>
                          )}
                        </motion.button>
                      ))}
                    </div>
                  )}
                </div>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

NotificationBell.displayName = 'NotificationBell';

export default NotificationBell;