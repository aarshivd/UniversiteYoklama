'use client';


import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, CheckCircle2, XCircle, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/utils/cn';
import { STORAGE_KEYS } from '@/utils/constants';
import notificationsApi from '@/services/api/notificationsApi';
import type { BackendNotification } from '@/services/api/notificationsApi';

// ============================================================================
// TYPES
// ============================================================================
export type NotificationType = 'success' | 'error' | 'warning' | 'info' | 'attendance' | 'excuse';
export type NotificationPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

// Toast notification (temporary)
export interface ToastNotification {
  id: string;
  type: NotificationType;
  title?: string;
  message: string;
  duration?: number;
  position?: NotificationPosition;
}

// Persistent notification (for header dropdown)
export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  href?: string;
}

export interface NotificationOptions {
  title?: string;
  duration?: number;
  position?: NotificationPosition;
}

export interface NotificationContextValue {
  // Toast notifications
  toasts: ToastNotification[];
  showNotification: (
    type: NotificationType,
    message: string,
    options?: NotificationOptions
  ) => void;
  success: (message: string, options?: NotificationOptions) => void;
  error: (message: string, options?: NotificationOptions) => void;
  warning: (message: string, options?: NotificationOptions) => void;
  info: (message: string, options?: NotificationOptions) => void;
  dismissToast: (id: string) => void;
  dismissAllToasts: () => void;

  // Persistent notifications
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;

  // Combined helper - shows toast AND adds persistent notification
  showToastAndPersist: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
}

// ============================================================================
// BACKEND SYNC HELPERS
// ============================================================================

const SERVER_PREFIX = 'server-';

function toServerNotificationId(id: string): number | null {
  if (!id.startsWith(SERVER_PREFIX)) return null;
  const parsed = parseInt(id.slice(SERVER_PREFIX.length), 10);
  return isNaN(parsed) ? null : parsed;
}

function mapBackendNotification(n: BackendNotification): Notification {
  const typeMap: Record<string, NotificationType> = {
    ExcuseApproved: 'excuse',
    ExcuseRejected: 'excuse',
    SessionStarted: 'attendance',
    DeviceRequestApproved: 'success',
    DeviceRequestRejected: 'error',
  };
  return {
    id: `${SERVER_PREFIX}${n.id}`,
    type: (typeMap[n.type] as NotificationType) ?? 'info',
    title: n.title,
    message: n.message,
    timestamp: n.createdAt,
    read: n.isRead,
    href: n.actionUrl,
  };
}

// ============================================================================
// CONTEXT
// ============================================================================
const NotificationContext = createContext<NotificationContextValue | null>(null);

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
}

// Alias for compatibility
export const useNotifications = useNotification;

// ============================================================================
// TOAST NOTIFICATION COMPONENT
// ============================================================================
interface ToastNotificationItemProps {
  readonly notification: ToastNotification;
  readonly onDismiss: (id: string) => void;
}

const toastConfig = {
  success: {
    icon: CheckCircle2,
    className: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800',
    iconClassName: 'text-emerald-600 dark:text-emerald-400',
  },
  error: {
    icon: XCircle,
    className: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
    iconClassName: 'text-red-600 dark:text-red-400',
  },
  warning: {
    icon: AlertCircle,
    className: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800',
    iconClassName: 'text-amber-600 dark:text-amber-400',
  },
  info: {
    icon: Info,
    className: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
    iconClassName: 'text-blue-600 dark:text-blue-400',
  },
  attendance: {
    icon: Info,
    className: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
    iconClassName: 'text-blue-600 dark:text-blue-400',
  },
  excuse: {
    icon: Info,
    className: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800',
    iconClassName: 'text-purple-600 dark:text-purple-400',
  },
};

function ToastNotificationItem({ notification, onDismiss }: ToastNotificationItemProps) {
  const config = toastConfig[notification.type];
  const Icon = config.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
      className={cn(
        'flex items-start gap-3 p-4 rounded-lg border shadow-lg',
        'backdrop-blur-sm min-w-[320px] max-w-[420px]',
        config.className
      )}
    >
      <Icon className={cn('w-5 h-5 flex-shrink-0 mt-0.5', config.iconClassName)} />

      <div className="flex-1 min-w-0">
        {notification.title && (
          <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">
            {notification.title}
          </h4>
        )}
        <p className="text-sm text-gray-700 dark:text-gray-300">
          {notification.message}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onDismiss(notification.id)}
        className={cn(
          'flex-shrink-0 p-1 rounded hover:bg-black/5 dark:hover:bg-white/5',
          'transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1',
          config.iconClassName
        )}
        aria-label="Bildirimi kapat"
        title="Kapat"
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

// ============================================================================
// TOAST NOTIFICATION CONTAINER
// ============================================================================
interface ToastNotificationContainerProps {
  readonly notifications: ToastNotification[];
  readonly position: NotificationPosition;
  readonly onDismiss: (id: string) => void;
}

const positionClasses: Record<NotificationPosition, string> = {
  'top-left': 'top-4 left-4 items-start',
  'top-center': 'top-4 left-1/2 -translate-x-1/2 items-center',
  'top-right': 'top-4 right-4 items-end',
  'bottom-left': 'bottom-4 left-4 items-start',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2 items-center',
  'bottom-right': 'bottom-4 right-4 items-end',
};

function ToastNotificationContainer({
  notifications,
  position,
  onDismiss,
}: ToastNotificationContainerProps) {
  if (notifications.length === 0) return null;

  return (
    <div
      className={cn(
        'fixed z-50 flex flex-col gap-2 pointer-events-none',
        positionClasses[position]
      )}
    >
      <AnimatePresence mode="popLayout">
        {notifications.map((notification) => (
          <div key={notification.id} className="pointer-events-auto">
            <ToastNotificationItem notification={notification} onDismiss={onDismiss} />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ============================================================================
// PROVIDER
// ============================================================================
interface NotificationProviderProps {
  readonly children: ReactNode;
  readonly defaultPosition?: NotificationPosition;
  readonly defaultDuration?: number;
}

export function NotificationProvider({
  children,
  defaultPosition = 'top-right',
  defaultDuration = 5000,
}: NotificationProviderProps) {
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Load persistent notifications — backend first, localStorage fallback
  useEffect(() => {
  
    const hasToken = !!localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    if (!hasToken) {
      try {
        const stored = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
        if (stored) setNotifications(JSON.parse(stored));
      } catch { /* ignore */ }
      return;
    }

    notificationsApi.getAll(1, 50)
      .then((backendItems) => {
  
        const serverNotifications = backendItems.map(mapBackendNotification);
        setNotifications((prev) => {
  
          // Keep local-only notifications (not server-prefixed), merge with server ones
          const localOnly = prev.filter((n) => !n.id.startsWith(SERVER_PREFIX));
          return [...serverNotifications, ...localOnly].slice(0, 50);
        });
      })
      .catch(() => {
  
        // Backend unavailable — fall back to localStorage
        try {
          const stored = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
          if (stored) setNotifications(JSON.parse(stored));
        } catch { /* ignore */ }
      });
  }, []);

  // Save persistent notifications to localStorage
  useEffect(() => {
  
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
    } catch (error) {
      console.error('Error saving notifications:', error);
    }
  }, [notifications]);

  // Cleanup old notifications (older than 7 days) on mount
  useEffect(() => {
  
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    setNotifications((prev) => prev.filter((n) => n.timestamp > sevenDaysAgo));
  }, []);

  // Calculate unread count
  const unreadCount = notifications.filter((n) => !n.read).length;

  // Group toasts by position
  const toastsByPosition = toasts.reduce((acc, toast) => {
  
    const position = toast.position || defaultPosition;
    if (!acc[position]) {
      acc[position] = [];
    }
    acc[position].push(toast);
    return acc;
  }, {} as Record<NotificationPosition, ToastNotification[]>);

  // Toast methods
  const dismissToast = useCallback((id: string) => {
  
    setToasts((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const dismissAllToasts = useCallback(() => {
  
    setToasts([]);
  }, []);

  const showNotification = useCallback(
    (
      type: NotificationType,
      message: string,
      options?: NotificationOptions
    ) => {
  
      const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
      const duration = options?.duration ?? defaultDuration;

      const toast: ToastNotification = {
        id,
        type,
        message,
        title: options?.title,
        position: options?.position || defaultPosition,
        duration,
      };

      setToasts((prev) => [...prev, toast]);

      // Auto dismiss
      if (duration > 0) {
        setTimeout(() => {
  
          dismissToast(id);
        }, duration);
      }
    },
    [defaultPosition, defaultDuration, dismissToast]
  );

  const success = useCallback(
    (message: string, options?: NotificationOptions) => {
  
      showNotification('success', message, options);
    },
    [showNotification]
  );

  const error = useCallback(
    (message: string, options?: NotificationOptions) => {
  
      showNotification('error', message, options);
    },
    [showNotification]
  );

  const warning = useCallback(
    (message: string, options?: NotificationOptions) => {
  
      showNotification('warning', message, options);
    },
    [showNotification]
  );

  const info = useCallback(
    (message: string, options?: NotificationOptions) => {
  
      showNotification('info', message, options);
    },
    [showNotification]
  );

  // Persistent notification methods
  const addNotification = useCallback(
    (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
  
      setNotifications((prev) => {
  
        // Deduplication: Check if similar notification exists within last hour
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
        const isDuplicate = prev.some(
          (n) =>
            n.type === notification.type &&
            n.title === notification.title &&
            n.timestamp > oneHourAgo
        );

        if (isDuplicate) return prev;

        const newNotification: Notification = {
          ...notification,
          id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
          timestamp: new Date().toISOString(),
          read: false,
        };

        // Keep max 50 notifications
        return [newNotification, ...prev].slice(0, 50);
      });
    },
    []
  );

  const markAsRead = useCallback((id: string) => {
  
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    const serverId = toServerNotificationId(id);
    if (serverId !== null) {
      notificationsApi.markAsRead(serverId).catch(() => {
   /* ignore */ });
    }
  }, []);

  const markAllAsRead = useCallback(() => {
  
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    notificationsApi.markAllAsRead().catch(() => {
   /* ignore */ });
  }, []);

  const removeNotification = useCallback((id: string) => {
  
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    const serverId = toServerNotificationId(id);
    if (serverId !== null) {
      notificationsApi.delete(serverId).catch(() => {
   /* ignore */ });
    }
  }, []);

  const clearAll = useCallback(() => {
  
    setNotifications([]);
    notificationsApi.deleteAll().catch(() => {
   /* ignore */ });
  }, []);

  // Combined helper - shows toast AND adds persistent notification
  const showToastAndPersist = useCallback(
    (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
  
      // Show toast
      showNotification(notification.type, notification.message, {
        title: notification.title,
      });
      // Add persistent notification
      addNotification(notification);
    },
    [showNotification, addNotification]
  );

  const value: NotificationContextValue = useMemo(
    () => ({
      toasts,
      showNotification,
      success,
      error,
      warning,
      info,
      dismissToast,
      dismissAllToasts,
      notifications,
      unreadCount,
      addNotification,
      markAsRead,
      markAllAsRead,
      removeNotification,
      clearAll,
      showToastAndPersist,
    }),
    [
      toasts,
      showNotification,
      success,
      error,
      warning,
      info,
      dismissToast,
      dismissAllToasts,
      notifications,
      unreadCount,
      addNotification,
      markAsRead,
      markAllAsRead,
      removeNotification,
      clearAll,
      showToastAndPersist,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {/* Render toast containers for each position */}
      {(Object.keys(toastsByPosition) as NotificationPosition[]).map((position) => (
        <ToastNotificationContainer
          key={position}
          notifications={toastsByPosition[position]}
          position={position}
          onDismiss={dismissToast}
        />
      ))}
    </NotificationContext.Provider>
  );
}
