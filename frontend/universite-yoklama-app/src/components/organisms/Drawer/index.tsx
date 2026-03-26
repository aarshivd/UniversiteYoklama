'use client';


import { useEffect, useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { cva, type VariantProps } from 'class-variance-authority';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/utils/cn';
import { Button } from '@/components/atoms/Button';

const drawerVariants = cva(
  [
    'fixed top-0 h-full z-50',
    'bg-white dark:bg-mtu-navy-900',
    'shadow-2xl',
    'border-mtu-gray-200 dark:border-mtu-navy-700',
    'flex flex-col',
    'overflow-hidden',
  ],
  {
    variants: {
      position: {
        left: 'left-0 border-r',
        right: 'right-0 border-l',
      },
      size: {
        sm: 'w-full max-w-sm',
        md: 'w-full max-w-md',
        lg: 'w-full max-w-lg',
        xl: 'w-full max-w-xl',
        full: 'w-full',
      },
      variant: {
        default: '',
        glass: 'backdrop-blur-xl bg-white/80 dark:bg-mtu-navy-900/80',
      },
    },
    defaultVariants: {
      position: 'right',
      size: 'md',
      variant: 'default',
    },
  }
);

export interface DrawerProps extends VariantProps<typeof drawerVariants> {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  closeOnOverlay?: boolean;
  closeOnEscape?: boolean;
  showCloseButton?: boolean;
  showOverlay?: boolean;
  className?: string;
}

const slideVariants = {
  left: {
    initial: { x: '-100%' },
    animate: { x: 0 },
    exit: { x: '-100%' },
  },
  right: {
    initial: { x: '100%' },
    animate: { x: 0 },
    exit: { x: '100%' },
  },
};

// Helper component for close button with translations
function DrawerCloseButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={onClick}
      aria-label={t('components.drawer.closeAriaLabel')}
      className="shrink-0"
    >
      <X className="w-5 h-5" />
    </Button>
  );
}

export function Drawer({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  position = 'right',
  size = 'md',
  variant = 'default',
  closeOnOverlay = true,
  closeOnEscape = true,
  showCloseButton = true,
  showOverlay = true,
  className,
}: Readonly<DrawerProps>) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  // Handle escape key
  useEffect(() => {
  
    if (!closeOnEscape) return;

    const handleEscape = (e: KeyboardEvent) => {
  
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose, closeOnEscape]);

  // Lock body scroll when open
  useEffect(() => {
  
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement;
      document.body.style.overflow = 'hidden';

      // Focus the drawer
      setTimeout(() => {
  
        drawerRef.current?.focus();
      }, 0);
    } else {
      document.body.style.overflow = '';

      // Restore focus
      previousActiveElement.current?.focus();
    }

    return () => {
  
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleOverlayClick = useCallback(() => {
  
    if (closeOnOverlay) {
      onClose();
    }
  }, [closeOnOverlay, onClose]);

  const positionKey = position || 'right';
  const variants = slideVariants[positionKey];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby={title ? 'drawer-title' : undefined}>
          {/* Overlay */}
          {showOverlay && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={handleOverlayClick}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              aria-hidden="true"
            />
          )}

          {/* Drawer */}
          <motion.div
            ref={drawerRef}
            tabIndex={-1}
            initial={variants.initial}
            animate={variants.animate}
            exit={variants.exit}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={cn(drawerVariants({ position, size, variant }), className)}
          >
            {/* Header */}
            {(title || showCloseButton) && (
              <div className="shrink-0 px-6 py-4 border-b border-mtu-gray-200 dark:border-mtu-navy-700">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {title && (
                      <h2
                        id="drawer-title"
                        className="text-xl font-bold text-mtu-navy-900 dark:text-white"
                      >
                        {title}
                      </h2>
                    )}
                    {description && (
                      <p className="mt-1 text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
                        {description}
                      </p>
                    )}
                  </div>

                  {showCloseButton && (
                    <DrawerCloseButton onClick={onClose} />
                  )}
                </div>
              </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {children}
            </div>

            {/* Footer */}
            {footer && (
              <div className="shrink-0 px-6 py-4 border-t border-mtu-gray-200 dark:border-mtu-navy-700 bg-mtu-gray-50 dark:bg-mtu-navy-800/50">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// Drawer with confirm actions preset
interface DrawerWithActionsProps extends Omit<DrawerProps, 'footer'> {
  onConfirm?: () => void;
  onCancel?: () => void;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: 'primary' | 'danger' | 'success';
  isLoading?: boolean;
  showCancel?: boolean;
}

export function DrawerWithActions({
  onConfirm,
  onCancel,
  confirmText,
  cancelText,
  confirmVariant = 'primary',
  isLoading = false,
  showCancel = true,
  onClose,
  ...props
}: Readonly<DrawerWithActionsProps>) {
  const { t } = useTranslation();
  const finalConfirmText = confirmText || t('components.drawer.saveText');
  const finalCancelText = cancelText || t('components.drawer.cancelText');

  const handleCancel = () => {

    onCancel?.();
    onClose();
  };

  const handleConfirm = () => {

    onConfirm?.();
  };

  return (
    <Drawer
      {...props}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-end gap-3">
          {showCancel && (
            <Button variant="ghost" onClick={handleCancel} disabled={isLoading}>
              {finalCancelText}
            </Button>
          )}
          <Button
            variant={confirmVariant === 'danger' ? 'danger' : confirmVariant === 'success' ? 'success' : 'primary'}
            onClick={handleConfirm}
            isLoading={isLoading}
          >
            {finalConfirmText}
          </Button>
        </div>
      }
    />
  );
}

export { drawerVariants };
