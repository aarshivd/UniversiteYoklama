'use client';


import { useState, useRef, useEffect, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/utils/cn';

import { GlassCard } from '../GlassCard';
import { Icon } from '../../atoms/Icon';
import { Badge } from '../../atoms/Badge';
import { Button, IconButton } from '../../atoms/Button';
import { getCurrentDateFnsLocale } from '@/utils/date';

export interface Notification {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly type?: 'info' | 'success' | 'warning' | 'error' | 'attendance' | 'excuse';
  readonly timestamp: Date | string;
  readonly read?: boolean;
  readonly href?: string;
  readonly action?: {
    readonly label: string;
    readonly onClick: () => void;
  };
}

export interface NotificationBellProps {
  readonly notifications?: Notification[];
  readonly unreadCount?: number;
  readonly onNotificationClick?: (notification: Notification) => void;
  readonly onMarkAllRead?: () => void;
  readonly onClearAll?: () => void;
  readonly className?: string;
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
      >
        <div className="relative">
          <IconButton
            ref={ref}
            icon={Bell}
            variant="ghost"
            size="icon-sm"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Bildirimler"
            aria-expanded={isOpen}
            aria-haspopup="true"
          />
          {displayCount > 0 && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-1 -right-1 pointer-events-none"
            >
              <Badge
                variant="error"
                size="xs"
                className="min-w-5 h-5 flex items-center justify-center px-1"
              >
                {displayCount > 99 ? '99+' : displayCount}
              </Badge>
            </motion.div>
          )}
        </div>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="absolute top-full right-0 mt-2 z-50 w-80 sm:w-96"
              role="menu"
              aria-label="Bildirimler menüsü"
            >
              <GlassCard variant="strong" padding="none" className="max-h-96 overflow-hidden flex flex-col">
                <div className="flex items-center justify-between p-4 border-b border-white/10">
                  <h3 className="text-lg font-semibold text-white">
                    Bildirimler
                  </h3>
                  <div className="flex items-center gap-2">
                    {onMarkAllRead && unreadNotifications.length > 0 && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={onMarkAllRead}
                        className="text-xs"
                      >
                        Tümünü okundu işaretle
                      </Button>
                    )}
                    {onClearAll && notifications.length > 0 && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={onClearAll}
                        className="text-xs"
                      >
                        Temizle
                      </Button>
                    )}
                  </div>
                </div>

                <div className="overflow-y-auto flex-1">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <Icon icon={Bell} size="xl" color="gray" className="mx-auto mb-2" />
                      <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                        Bildirim yok
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-white/10">
                      {notifications.map((notification, index) => (
                        <motion.div
                          key={notification.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                        >
                          <Button
                            variant="ghost"
                            fullWidth
                            ripple={false}
                            onClick={() => handleNotificationClick(notification)}
                            className={cn(
                              'justify-start text-left p-4 h-auto rounded-none font-normal',
                              'hover:bg-white/10 focus:bg-white/10',
                              !notification.read && 'bg-mtu-turquoise-500/5'
                            )}
                            role="menuitem"
                          >
                            <div className="flex items-start gap-3 w-full">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <p className="text-sm font-medium text-white">
                                    {notification.title}
                                  </p>
                                  {!notification.read && (
                                    <div className="w-2 h-2 rounded-full bg-mtu-turquoise-500" aria-hidden="true" />
                                  )}
                                </div>
                                <p className="text-xs text-mtu-gray-400 mb-2 line-clamp-2">
                                  {notification.message}
                                </p>
                                <p className="text-xs text-mtu-gray-500">
                                  {format(
                                    typeof notification.timestamp === 'string'
                                      ? new Date(notification.timestamp)
                                      : notification.timestamp,
                                    'dd MMM, HH:mm',
                                    { locale: getCurrentDateFnsLocale() }
                                  )}
                                </p>
                              </div>
                            </div>
                            {notification.action && (
                              <div className="mt-2 w-full">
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
                          </Button>
                        </motion.div>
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

