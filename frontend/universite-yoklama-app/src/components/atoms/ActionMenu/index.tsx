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
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/utils/cn';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';

// ═══════════════════════════════════════════════════════════════════════════════
// CONTEXT
// ═══════════════════════════════════════════════════════════════════════════════

interface ActionMenuContextType {
  readonly isOpen: boolean;
  readonly setIsOpen: (open: boolean) => void;
  readonly triggerRef: RefObject<HTMLElement | null>;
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
  readonly children: ReactNode;
  readonly defaultOpen?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
}

export function ActionMenu({ children, defaultOpen = false, onOpenChange }: Readonly<ActionMenuProps>) {
  const [isOpen, setIsOpenInternal] = useState(defaultOpen);
  const triggerRef = useRef<HTMLElement | null>(null);

  const setIsOpen = (open: boolean) => {
  
    setIsOpenInternal(open);
    onOpenChange?.(open);
  };

  return (
    <ActionMenuContext.Provider value={{ isOpen, setIsOpen, triggerRef }}>
      <div className="relative inline-flex items-center">{children}</div>
    </ActionMenuContext.Provider>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACTION MENU TRIGGER
// ═══════════════════════════════════════════════════════════════════════════════

export interface ActionMenuTriggerProps {
  readonly children: ReactElement;
  readonly asChild?: boolean;
}

export function ActionMenuTrigger({ children, asChild = false }: Readonly<ActionMenuTriggerProps>) {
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
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={handleClick}
      ref={triggerRef as RefObject<HTMLButtonElement>}
      aria-haspopup="menu"
      aria-expanded={isOpen}
      ripple={false}
    >
      {children}
    </Button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACTION MENU CONTENT
// ═══════════════════════════════════════════════════════════════════════════════

export interface ActionMenuContentProps {
  readonly children: ReactNode;
  readonly align?: 'start' | 'end' | 'center';
  readonly sideOffset?: number;
  readonly className?: string;
}

export function ActionMenuContent({
  children,
  align = 'end',
  sideOffset = 4,
  className,
}: Readonly<ActionMenuContentProps>) {
  const { isOpen, setIsOpen, triggerRef } = useActionMenuContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [mounted, setMounted] = useState(false);

  // Handle client-side mounting for Portal
  useEffect(() => {
  
    setMounted(true);
  }, []);

  // Calculate position based on trigger element
  useEffect(() => {
  
    if (isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const scrollY = window.scrollY;
      const scrollX = window.scrollX;

      let left = rect.left + scrollX;
      if (align === 'end') {
        left = rect.right + scrollX - 160; // min-width of dropdown
      } else if (align === 'center') {
        left = rect.left + scrollX + rect.width / 2 - 80;
      }

      setPosition({
        top: rect.bottom + scrollY + sideOffset,
        left: Math.max(8, left), // Prevent going off-screen left
      });
    }
  }, [isOpen, triggerRef, align, sideOffset]);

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

    // Close on scroll
    const handleScroll = () => {
  
      setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
      window.addEventListener('scroll', handleScroll, true);
      return () => {
  
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleEscape);
        window.removeEventListener('scroll', handleScroll, true);
      };
    }
  }, [isOpen, setIsOpen, triggerRef]);

  // Don't render on server or before mount
  if (!mounted) return null;

  const dropdownContent = (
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
          style={{
            position: 'fixed',
            top: position.top,
            left: position.left,
            zIndex: 9999,
          }}
          className={cn('min-w-40', className)}
        >
          <GlassCard variant="strong" padding="sm" className="py-1">
            {children}
          </GlassCard>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // Use Portal to render dropdown at body level
  return createPortal(dropdownContent, document.body);
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACTION MENU ITEM
// ═══════════════════════════════════════════════════════════════════════════════

export interface ActionMenuItemProps {
  readonly children: ReactNode;
  readonly onClick?: () => void;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly variant?: 'default' | 'danger';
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
      <Button
        ref={ref}
        variant="ghost"
        size="sm"
        onClick={handleClick}
        disabled={disabled}
        ripple={false}
        fullWidth
        className={cn(
          'justify-start text-left px-3 py-2 rounded-lg font-medium transition-colors',
          'hover:bg-mtu-navy-50 dark:hover:bg-white/10 focus:bg-mtu-navy-50 dark:focus:bg-white/10',
          variant === 'danger' && 'text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 focus:text-red-700 dark:focus:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/10',
          variant === 'default' && 'text-mtu-navy-700 dark:text-white hover:text-mtu-navy-900',
          className
        )}
        role="menuitem"
      >
        {children}
      </Button>
    );
  }
);

ActionMenuItem.displayName = 'ActionMenuItem';

// ═══════════════════════════════════════════════════════════════════════════════
// ACTION MENU SEPARATOR
// ═══════════════════════════════════════════════════════════════════════════════

export interface ActionMenuSeparatorProps {
  readonly className?: string;
}

export function ActionMenuSeparator({ className }: Readonly<ActionMenuSeparatorProps>) {
  return (
    <div
      role="separator"
      aria-hidden="true"
      className={cn('h-px my-1 bg-white/10', className)}
    />
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACTION MENU LABEL
// ═══════════════════════════════════════════════════════════════════════════════

export interface ActionMenuLabelProps {
  readonly children: ReactNode;
  readonly className?: string;
}

export function ActionMenuLabel({ children, className }: Readonly<ActionMenuLabelProps>) {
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
