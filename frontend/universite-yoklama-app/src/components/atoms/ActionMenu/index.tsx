'use client';

import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  forwardRef,
  type ReactNode,
  type ReactElement,
  type RefObject,
  type MouseEvent,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/utils/cn';
import { GlassCard } from '@/components/molecules/GlassCard';

// ═══════════════════════════════════════════════════════════════════════════════
// CONTEXT
// ═══════════════════════════════════════════════════════════════════════════════

interface ActionMenuContextType {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  triggerRef: RefObject<HTMLElement | null>;
}

const ActionMenuContext = createContext<ActionMenuContextType | null>(null);

function useActionMenuContext() {
  const context = useContext(ActionMenuContext);
  if (!context) {
    throw new Error('ActionMenu compound components must be used within ActionMenu');
  }
  return context;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACTION MENU (ROOT)
// ═══════════════════════════════════════════════════════════════════════════════

export interface ActionMenuProps {
  children: ReactNode;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ActionMenu({ children, defaultOpen = false, onOpenChange }: ActionMenuProps) {
  const [isOpen, setIsOpenInternal] = useState(defaultOpen);
  const triggerRef = useRef<HTMLElement | null>(null);

  const setIsOpen = (open: boolean) => {
    setIsOpenInternal(open);
    onOpenChange?.(open);
  };

  return (
    <ActionMenuContext.Provider value={{ isOpen, setIsOpen, triggerRef }}>
      <div className="relative inline-block">{children}</div>
    </ActionMenuContext.Provider>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACTION MENU TRIGGER
// ═══════════════════════════════════════════════════════════════════════════════

export interface ActionMenuTriggerProps {
  children: ReactElement;
  asChild?: boolean;
}

export function ActionMenuTrigger({ children, asChild = false }: ActionMenuTriggerProps) {
  const { isOpen, setIsOpen, triggerRef } = useActionMenuContext();

  const handleClick = (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setIsOpen(!isOpen);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as ReactElement<{ onClick?: (e: MouseEvent) => void; ref?: RefObject<HTMLElement> }>, {
      onClick: (e: MouseEvent) => {
        handleClick(e);
        // Call original onClick if exists
        const originalOnClick = (children as ReactElement<{ onClick?: (e: MouseEvent) => void }>).props.onClick;
        if (originalOnClick) originalOnClick(e);
      },
      ref: triggerRef as RefObject<HTMLElement>,
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      ref={triggerRef as RefObject<HTMLButtonElement>}
      aria-haspopup="menu"
      aria-expanded={isOpen}
    >
      {children}
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACTION MENU CONTENT
// ═══════════════════════════════════════════════════════════════════════════════

export interface ActionMenuContentProps {
  children: ReactNode;
  align?: 'start' | 'end' | 'center';
  sideOffset?: number;
  className?: string;
}

export function ActionMenuContent({
  children,
  align = 'end',
  sideOffset = 4,
  className,
}: ActionMenuContentProps) {
  const { isOpen, setIsOpen, triggerRef } = useActionMenuContext();
  const contentRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: globalThis.MouseEvent) => {
      const target = event.target as Node;

      if (
        contentRef.current &&
        !contentRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    // Close on escape
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleEscape);
      };
    }
  }, [isOpen, setIsOpen, triggerRef]);

  const alignClasses = {
    start: 'left-0',
    end: 'right-0',
    center: 'left-1/2 -translate-x-1/2',
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={contentRef}
          role="menu"
          aria-orientation="vertical"
          initial={{ opacity: 0, y: -8, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.95 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          style={{ marginTop: sideOffset }}
          className={cn(
            'absolute top-full z-50 min-w-[160px]',
            alignClasses[align],
            className
          )}
        >
          <GlassCard variant="strong" padding="sm" className="py-1">
            {children}
          </GlassCard>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACTION MENU ITEM
// ═══════════════════════════════════════════════════════════════════════════════

export interface ActionMenuItemProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  variant?: 'default' | 'danger';
}

export const ActionMenuItem = forwardRef<HTMLButtonElement, ActionMenuItemProps>(
  ({ children, onClick, disabled = false, className, variant = 'default' }, ref) => {
    const context = useContext(ActionMenuContext);

    const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (disabled) return;
      onClick?.();
      context?.setIsOpen(false);
    };

    return (
      <button
        ref={ref}
        type="button"
        role="menuitem"
        onClick={handleClick}
        disabled={disabled}
        className={cn(
          'w-full flex items-center px-3 py-2 text-sm text-left',
          'hover:bg-white/10 focus:bg-white/10 transition-colors rounded-lg',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-mtu-turquoise-500',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          variant === 'danger' && 'text-red-400 hover:text-red-300 focus:text-red-300',
          variant === 'default' && 'text-white',
          className
        )}
      >
        {children}
      </button>
    );
  }
);

ActionMenuItem.displayName = 'ActionMenuItem';

// ═══════════════════════════════════════════════════════════════════════════════
// ACTION MENU SEPARATOR
// ═══════════════════════════════════════════════════════════════════════════════

export interface ActionMenuSeparatorProps {
  className?: string;
}

export function ActionMenuSeparator({ className }: ActionMenuSeparatorProps) {
  return (
    <div
      role="separator"
      className={cn('h-px my-1 bg-white/10', className)}
    />
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACTION MENU LABEL
// ═══════════════════════════════════════════════════════════════════════════════

export interface ActionMenuLabelProps {
  children: ReactNode;
  className?: string;
}

export function ActionMenuLabel({ children, className }: ActionMenuLabelProps) {
  return (
    <div
      className={cn(
        'px-3 py-1.5 text-xs font-semibold text-mtu-gray-400 uppercase tracking-wider',
        className
      )}
    >
      {children}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export default ActionMenu;
