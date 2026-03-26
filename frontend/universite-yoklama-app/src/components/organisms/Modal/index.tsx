'use client';


import { useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/utils/cn';
import { Button } from '@/components/atoms/Button';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeScaleVariants, safeFadeVariants } from '@/utils/motion';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | 'full';
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  showCloseButton?: boolean;
  className?: string;
  /** ARIA role for the modal */
  role?: 'dialog' | 'alertdialog';
  /** ID for aria-labelledby */
  labelledBy?: string;
  /** ID for aria-describedby */
  describedBy?: string;
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
  '5xl': 'max-w-5xl',
  '6xl': 'max-w-6xl',
  full: 'max-w-7xl',
};

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  closeOnEscape = true,
  showCloseButton = true,
  className,
  role = 'dialog',
  labelledBy,
  describedBy,
}: ModalProps) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();
  const modalId = useRef(`modal-${Math.random().toString(36).slice(2, 11)}`);
  const titleId = labelledBy || `${modalId.current}-title`;
  const descriptionId = describedBy || `${modalId.current}-description`;

  // Focus trap hook
  const focusTrapRef = useFocusTrap<HTMLDivElement>({
    enabled: isOpen,
    initialFocus: 'first',
    returnFocus: true,
    onEscape: closeOnEscape ? onClose : undefined,
  });

  // Additional ref to track the modal container for focus guard
  const modalContainerRef = useRef<HTMLDivElement>(null);
  // Track the last focused element inside the modal
  const lastFocusedInsideRef = useRef<HTMLElement | null>(null);

  // Focus guard: Prevents focus from escaping the modal during animations
  // This catches focus escape that the focus trap might miss due to Framer-motion timing
  useEffect(() => {
  
    if (!isOpen) {
      lastFocusedInsideRef.current = null;
      return;
    }

    const handleFocusIn = (event: FocusEvent) => {
  
      const modalElement = modalContainerRef.current;
      if (!modalElement) return;

      const focusedElement = event.target as HTMLElement;

      // If focus is inside the modal, track it
      if (modalElement.contains(focusedElement)) {
        lastFocusedInsideRef.current = focusedElement;
        return;
      }

      // Allow focus in portal-rendered nested dialogs (e.g., TimePicker)
      const closestDialog = focusedElement.closest('[role="dialog"][aria-modal="true"]');
      if (closestDialog && closestDialog !== modalElement) {
        return;
      }

      // If focus moved outside the modal, bring it back to the last focused element
      // Use requestAnimationFrame to avoid focus fighting
      requestAnimationFrame(() => {
  
        // If we have a last focused element and it's still in the DOM, focus it
        if (lastFocusedInsideRef.current && modalElement.contains(lastFocusedInsideRef.current)) {
          lastFocusedInsideRef.current.focus();
        } else {
          // Fallback: find inputs first (better UX for forms), then other focusables
          const inputs = modalElement.querySelectorAll<HTMLElement>(
            'input:not([disabled]), textarea:not([disabled]), select:not([disabled])'
          );
          if (inputs.length > 0) {
            inputs[0]?.focus();
          } else {
            const focusableElements = modalElement.querySelectorAll<HTMLElement>(
              'button:not([disabled]), [tabindex]:not([tabindex="-1"]), a[href]'
            );
            if (focusableElements.length > 0) {
              focusableElements[0]?.focus();
            } else {
              modalElement.focus();
            }
          }
        }
      });
    };

    document.addEventListener('focusin', handleFocusIn);

    return () => {
  
      document.removeEventListener('focusin', handleFocusIn);
    };
  }, [isOpen]);

  // Lock body scroll when open
  useEffect(() => {
  
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
  
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleBackdropClick = useCallback(() => {
  
    if (closeOnBackdrop) {
      onClose();
    }
  }, [closeOnBackdrop, onClose]);

  // Motion variants respecting reduced motion
  const backdropVariants = safeFadeVariants(reducedMotion);
  const modalVariants = safeScaleVariants(reducedMotion);

  // Portal to document.body to escape Framer Motion transform containing blocks
  // (transform on ancestor elements breaks position:fixed positioning)
  return typeof document !== 'undefined'
    ? createPortal(
        <AnimatePresence>
          {isOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              {/* Backdrop */}
              <motion.div
                initial={backdropVariants.initial}
                animate={backdropVariants.animate}
                exit={backdropVariants.exit}
                transition={backdropVariants.transition}
                onClick={handleBackdropClick}
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                aria-hidden="true"
              />

              {/* Modal */}
              <motion.div
                ref={(node) => {
  
                  // Attach both refs to the same element
                  if (focusTrapRef && typeof focusTrapRef === 'object') {
                    (focusTrapRef as { current: HTMLDivElement | null }).current = node;
                  }
                  modalContainerRef.current = node;
                }}
                tabIndex={-1}
                role={role}
                aria-modal="true"
                aria-labelledby={title ? titleId : undefined}
                aria-describedby={description ? descriptionId : undefined}
                initial={modalVariants.initial}
                animate={modalVariants.animate}
                exit={modalVariants.exit}
                transition={modalVariants.transition}
                className={cn(
                  'relative w-full',
                  'bg-white/80 backdrop-blur-2xl dark:bg-mtu-navy-900/85 dark:backdrop-blur-2xl',
                  'rounded-2xl',
                  'shadow-[0_25px_50px_rgba(38,47,89,0.12),inset_0_1px_0_rgba(255,255,255,0.5)]',
                  'dark:shadow-[0_25px_50px_rgba(0,0,0,0.4)]',
                  'border border-white/60 dark:border-white/10',
                  'max-h-[95vh] overflow-hidden',
                  'flex flex-col',
                  sizeClasses[size],
                  className
                )}
              >
                {/* Header */}
                {(title || showCloseButton) && (
                  <div className="shrink-0 px-6 py-4 border-b border-mtu-navy-100/50 dark:border-white/10">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        {title && (
                          <h2
                            id={titleId}
                            className="text-xl font-bold text-mtu-navy-900 dark:text-white"
                          >
                            {title}
                          </h2>
                        )}
                        {description && (
                          <p
                            id={descriptionId}
                            className="mt-1 text-sm text-mtu-gray-600 dark:text-mtu-gray-400"
                          >
                            {description}
                          </p>
                        )}
                      </div>

                      {showCloseButton && (
                        <button
                          type="button"
                          onClick={onClose}
                          aria-label={t('components.modal.closeAriaLabel')}
                          title={t('components.modal.closeTitle')}
                          className={cn(
                            'shrink-0 p-2 rounded-lg transition-colors',
                            'text-mtu-gray-400 hover:text-mtu-gray-600',
                            'hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800',
                            'focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500'
                          )}
                        >
                          <X className="w-5 h-5" />
                        </button>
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
                  <div className="shrink-0 px-6 py-4 border-t border-mtu-navy-100/50 dark:border-white/10 bg-mtu-navy-50/30 dark:bg-mtu-navy-800/30">
                    {footer}
                  </div>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )
    : null;
}

// Confirmation Modal Preset
interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
  isLoading?: boolean;
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText,
  cancelText,
  variant = 'danger',
  isLoading = false,
}: ConfirmModalProps) {
  const { t } = useTranslation();
  const buttonVariant = variant === 'danger' ? 'danger' : variant === 'warning' ? 'action' : 'primary';
  const finalConfirmText = confirmText || t('common.confirm');
  const finalCancelText = cancelText || t('common.cancel');

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      role="alertdialog"
      footer={
        <div className="flex items-center justify-end gap-3">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isLoading}
          >
            {finalCancelText}
          </Button>
          <Button
            variant={buttonVariant}
            onClick={onConfirm}
            isLoading={isLoading}
          >
            {finalConfirmText}
          </Button>
        </div>
      }
    >
      {/* Additional content can be added here if needed */}
      {/* Provide at least an empty fragment as children */}
      <></>
    </Modal>
  );
}
