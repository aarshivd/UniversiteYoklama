'use client';


import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  X,
} from 'lucide-react';
import { cn } from '@/utils/cn';

// ============================================================================
// TYPES
// ============================================================================

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  duration?: number;
}

interface ToastContextValue {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

// ============================================================================
// CONTEXT
// ============================================================================

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

// Helper hook for convenience
export function useToastActions() {
  const { addToast } = useToast();

  return {
    success: (title: string, description?: string, duration?: number) =>
      addToast({ type: 'success', title, description, duration }),
    error: (title: string, description?: string, duration?: number) =>
      addToast({ type: 'error', title, description, duration }),
    warning: (title: string, description?: string, duration?: number) =>
      addToast({ type: 'warning', title, description, duration }),
    info: (title: string, description?: string, duration?: number) =>
      addToast({ type: 'info', title, description, duration }),
  };
}

// ============================================================================
// STYLING
// ============================================================================

const toastIcons = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const toastStyles = {
  success: {
    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
    border: 'border-emerald-200 dark:border-emerald-800',
    icon: 'text-emerald-500',
    title: 'text-emerald-800 dark:text-emerald-200',
    progress: 'bg-emerald-500',
  },
  error: {
    bg: 'bg-red-50 dark:bg-red-900/20',
    border: 'border-red-200 dark:border-red-800',
    icon: 'text-red-500',
    title: 'text-red-800 dark:text-red-200',
    progress: 'bg-red-500',
  },
  warning: {
    bg: 'bg-amber-50 dark:bg-amber-900/20',
    border: 'border-amber-200 dark:border-amber-800',
    icon: 'text-amber-500',
    title: 'text-amber-800 dark:text-amber-200',
    progress: 'bg-amber-500',
  },
  info: {
    bg: 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/20',
    border: 'border-mtu-turquoise-200 dark:border-mtu-turquoise-800',
    icon: 'text-mtu-turquoise-500',
    title: 'text-mtu-turquoise-800 dark:text-mtu-turquoise-200',
    progress: 'bg-mtu-turquoise-500',
  },
};

// ============================================================================
// TOAST ITEM COMPONENT
// ============================================================================

interface ToastItemProps {
  toast: Toast;
  onRemove: () => void;
}

function ToastItem({ toast, onRemove }: ToastItemProps) {
  const Icon = toastIcons[toast.type];
  const styles = toastStyles[toast.type];
  const duration = toast.duration || 5000;

  // Auto-dismiss progress bar
  useEffect(() => {
  
    const timer = setTimeout(onRemove, duration);
    return () => clearTimeout(timer);
  }, [duration, onRemove]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20, scale: 0.95, x: 50 }}
      animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
      exit={{ opacity: 0, x: 100, scale: 0.95 }}
      transition={{
        type: 'spring',
        stiffness: 400,
        damping: 25,
      }}
      className={cn(
        'w-full max-w-sm overflow-hidden',
        'rounded-xl border shadow-lg backdrop-blur-sm',
        'pointer-events-auto',
        styles.bg,
        styles.border
      )}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', delay: 0.1 }}
          >
            <Icon className={cn('w-5 h-5 shrink-0 mt-0.5', styles.icon)} />
          </motion.div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <p className={cn('text-sm font-semibold', styles.title)}>
              {toast.title}
            </p>
            {toast.description && (
              <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 mt-1">
                {toast.description}
              </p>
            )}
          </div>

          {/* Close Button */}
          <motion.button
            type="button"
            onClick={onRemove}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            aria-label="Bildirimi kapat"
            className={cn(
              'shrink-0 p-1.5 rounded-lg transition-colors',
              'hover:bg-black/5 dark:hover:bg-white/5',
              styles.title
            )}
          >
            <X className="w-4 h-4" />
          </motion.button>
        </div>
      </div>

      {/* Progress Bar */}
      <motion.div
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: duration / 1000, ease: 'linear' }}
        style={{ transformOrigin: 'left' }}
        className={cn('h-1', styles.progress)}
      />
    </motion.div>
  );
}

// ============================================================================
// TOAST PROVIDER
// ============================================================================

interface ToastProviderProps {
  children: ReactNode;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
  maxToasts?: number;
}

const positionClasses = {
  'top-right': 'top-4 right-4',
  'top-left': 'top-4 left-4',
  'bottom-right': 'bottom-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'top-center': 'top-4 left-1/2 -translate-x-1/2',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
};

export function ToastProvider({
  children,
  position = 'top-right',
  maxToasts = 5,
}: ToastProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback(
    (toast: Omit<Toast, 'id'>) => {
  
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      const newToast = { ...toast, id };

      setToasts((prev) => {
  
        const updated = [...prev, newToast];
        // Limit max toasts
        if (updated.length > maxToasts) {
          return updated.slice(-maxToasts);
        }
        return updated;
      });
    },
    [maxToasts]
  );

  const removeToast = useCallback((id: string) => {
  
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}

      {/* Toast Container */}
      <div
        className={cn(
          'fixed z-[100] flex flex-col gap-2 pointer-events-none',
          positionClasses[position]
        )}
        role="region"
        aria-label="Bildirimler"
        aria-live="polite"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => (
            <ToastItem
              key={toast.id}
              toast={toast}
              onRemove={() => removeToast(toast.id)}
            />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

// ============================================================================
// STANDALONE TOAST FUNCTIONS (for use outside React components)
// ============================================================================

let toastFn: ((toast: Omit<Toast, 'id'>) => void) | null = null;

export function setToastFunction(fn: (toast: Omit<Toast, 'id'>) => void) {
  toastFn = fn;
}

export const toast = {
  success: (title: string, description?: string, duration?: number) => {
  
    toastFn?.({ type: 'success', title, description, duration });
  },
  error: (title: string, description?: string, duration?: number) => {
  
    toastFn?.({ type: 'error', title, description, duration });
  },
  warning: (title: string, description?: string, duration?: number) => {
  
    toastFn?.({ type: 'warning', title, description, duration });
  },
  info: (title: string, description?: string, duration?: number) => {
  
    toastFn?.({ type: 'info', title, description, duration });
  },
};

// ============================================================================
// TOAST CONNECTOR (to connect standalone toast to provider)
// ============================================================================

export function ToastConnector() {
  const { addToast } = useToast();

  useEffect(() => {
  
    setToastFunction(addToast);
    return () => setToastFunction(() => {
  });
  }, [addToast]);

  return null;
}
