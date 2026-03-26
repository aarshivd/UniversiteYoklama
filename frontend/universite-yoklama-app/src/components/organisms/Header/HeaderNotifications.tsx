'use client';


import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  QrCode,
  FileText,
  AlertCircle,
  Info,
  CheckCircle,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { useNotifications, type Notification } from '@/contexts/NotificationContext';
import { useClickOutside } from '@/hooks/useClickOutside';
import { formatRelativeTime } from '@/utils/formatters';

// ============================================================================
// NOTIFICATION ICONS & COLORS
// ============================================================================
const notificationIcons = {
  info: Info,
  success: CheckCircle,
  warning: AlertCircle,
  error: AlertCircle,
  attendance: QrCode,
  excuse: FileText,
};

const notificationColors = {
  info: 'text-mtu-turquoise-500 bg-mtu-turquoise-100 dark:bg-mtu-turquoise-900/30',
  success: 'text-emerald-500 bg-emerald-100 dark:bg-emerald-900/30',
  warning: 'text-amber-500 bg-amber-100 dark:bg-amber-900/30',
  error: 'text-red-500 bg-red-100 dark:bg-red-900/30',
  attendance: 'text-blue-500 bg-blue-100 dark:bg-blue-900/30',
  excuse: 'text-purple-500 bg-purple-100 dark:bg-purple-900/30',
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================
export function HeaderNotifications() {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount, markAsRead, markAllAsRead, removeNotification, clearAll } =
    useNotifications();

  const containerRef = useClickOutside<HTMLDivElement>(() => setIsOpen(false));

  return (
    <div ref={containerRef} className="relative">
      {/* Bell Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'relative p-2 rounded-xl transition-colors',
          'hover:bg-mtu-navy-100/60 dark:hover:bg-white/10',
          isOpen && 'bg-mtu-navy-100/60 dark:bg-white/10'
        )}
        aria-label="Bildirimler"
      >
        <Bell className="h-5 w-5 text-mtu-navy-500 dark:text-mtu-gray-300" />

        {/* Unread Badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-5 w-5 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={cn(
              'absolute right-0 top-full mt-2 w-96 z-60',
              'bg-white/95 backdrop-blur-xl dark:bg-mtu-navy-800/95 dark:backdrop-blur-xl',
              'border border-mtu-navy-100/60 dark:border-white/10',
              'rounded-2xl shadow-[0_20px_40px_rgba(38,47,89,0.12)] dark:shadow-[0_20px_40px_rgba(0,0,0,0.3)] overflow-hidden'
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-mtu-navy-100/50 dark:border-white/10">
              <h3 className="font-semibold text-mtu-navy-900 dark:text-white">
                Bildirimler
                {unreadCount > 0 && (
                  <span className="ml-2 text-xs font-normal text-mtu-gray-500">
                    ({unreadCount} okunmamış)
                  </span>
                )}
              </h3>

              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className="p-1.5 rounded-lg text-mtu-gray-400 hover:text-mtu-turquoise-500 hover:bg-mtu-gray-100 dark:hover:bg-white/10 transition-colors"
                    title="Tümünü okundu işaretle"
                    aria-label="Tümünü okundu işaretle"
                  >
                    <CheckCheck className="h-4 w-4" />
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="p-1.5 rounded-lg text-mtu-gray-400 hover:text-red-500 hover:bg-mtu-gray-100 dark:hover:bg-white/10 transition-colors"
                    title="Tümünü temizle"
                    aria-label="Tümünü temizle"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Notifications List */}
            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="py-12 text-center">
                  <Bell className="h-10 w-10 mx-auto mb-3 text-mtu-gray-300 dark:text-mtu-gray-600" />
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                    Bildirim yok
                  </p>
                </div>
              ) : (
                <ul>
                  {notifications.map((notification) => (
                    <NotificationItem
                      key={notification.id}
                      notification={notification}
                      onMarkAsRead={() => markAsRead(notification.id)}
                      onRemove={() => removeNotification(notification.id)}
                      onClose={() => setIsOpen(false)}
                    />
                  ))}
                </ul>
              )}
            </div>

            {/* Footer */}
            {notifications.length > 0 && (
              <div className="p-3 border-t border-mtu-navy-100/50 dark:border-white/10">
                <Link
                  to="/notifications"
                  onClick={() => setIsOpen(false)}
                  className="block text-center text-sm font-medium text-mtu-turquoise-600 hover:text-mtu-turquoise-700 transition-colors"
                >
                  Tüm Bildirimleri Gör
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================================================
// NOTIFICATION ITEM COMPONENT
// ============================================================================
interface NotificationItemProps {
  readonly notification: Notification;
  readonly onMarkAsRead: () => void;
  readonly onRemove: () => void;
  readonly onClose: () => void;
}

function NotificationItem({
  notification,
  onMarkAsRead,
  onRemove,
  onClose,
}: NotificationItemProps) {
  const Icon = notificationIcons[notification.type];
  const colorClass = notificationColors[notification.type];

  const content = (
    <div
      className={cn(
        'flex gap-3 p-4 transition-colors',
        !notification.read && 'bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-900/10',
        'hover:bg-mtu-gray-50 dark:hover:bg-white/5'
      )}
    >
      {/* Icon */}
      <div className={cn('p-2 rounded-lg flex-shrink-0', colorClass)}>
        <Icon className="h-4 w-4" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p
          className={cn(
            'text-sm',
            !notification.read
              ? 'font-medium text-mtu-navy-900 dark:text-white'
              : 'text-mtu-gray-700 dark:text-mtu-gray-300'
          )}
        >
          {notification.title}
        </p>
        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5 line-clamp-2">
          {notification.message}
        </p>
        <p className="text-xs text-mtu-gray-400 dark:text-mtu-gray-500 mt-1">
          {formatRelativeTime(notification.timestamp)}
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-start gap-1 flex-shrink-0">
        {!notification.read && (
          <button
            type="button"
            onClick={(e) => {
  
              e.preventDefault();
              e.stopPropagation();
              onMarkAsRead();
            }}
            className="p-1 rounded text-mtu-gray-400 hover:text-mtu-turquoise-500 hover:bg-mtu-gray-100 dark:hover:bg-white/10 transition-colors"
            title="Okundu işaretle"
            aria-label="Okundu işaretle"
          >
            <Check className="h-3 w-3" />
          </button>
        )}
        <button
          type="button"
          onClick={(e) => {
  
            e.preventDefault();
            e.stopPropagation();
            onRemove();
          }}
          className="p-1 rounded text-mtu-gray-400 hover:text-red-500 hover:bg-mtu-gray-100 dark:hover:bg-white/10 transition-colors"
          title="Kaldır"
          aria-label="Kaldır"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );

  if (notification.href) {
    return (
      <li>
        <Link to={notification.href} onClick={onClose}>
          {content}
        </Link>
      </li>
    );
  }

  return <li>{content}</li>;
}
