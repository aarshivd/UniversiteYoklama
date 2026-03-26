'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// TOOLTIP COMPONENT
// Accessible tooltip with reduced motion support
// ═══════════════════════════════════════════════════════════════════════════════

import {
  forwardRef,
  useState,
  useRef,
  useEffect,
  useCallback,
  createContext,
  useContext,
} from 'react';
import type { ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { motion, AnimatePresence, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/utils/cn';
import { createPortal } from 'react-dom';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeTooltipVariants } from '@/utils/motion';

// ═══════════════════════════════════════════════════════════════════════════════
// TOOLTIP VARIANTS
// ═══════════════════════════════════════════════════════════════════════════════

const tooltipVariants = cva(
  [
    'absolute z-50',
    'px-3 py-2',
    'text-sm font-medium',
    'rounded-xl',
    'shadow-lg shadow-mtu-navy-500/20',
    'backdrop-blur-sm',
    'border',
    'max-w-xs',
    'whitespace-nowrap',
    'pointer-events-none',
    'select-none',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-mtu-navy-900/95 text-white',
          'border-mtu-turquoise-500/30',
        ],
        glass: [
          'bg-white/90 dark:bg-mtu-navy-900/90',
          'text-mtu-navy-900 dark:text-white',
          'border-white/30 dark:border-white/20',
          'backdrop-blur-md',
        ],
        success: [
          'bg-emerald-900/95 text-white',
          'border-emerald-500/30',
        ],
        warning: [
          'bg-amber-900/95 text-white',
          'border-amber-500/30',
        ],
        error: [
          'bg-red-900/95 text-white',
          'border-red-500/30',
        ],
        info: [
          'bg-mtu-turquoise-900/95 text-white',
          'border-mtu-turquoise-400/30',
        ],
      },
      size: {
        sm: 'px-2 py-1 text-xs',
        md: 'px-3 py-2 text-sm',
        lg: 'px-4 py-3 text-base',
      },
      position: {
        top: '',
        bottom: '',
        left: '',
        right: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
      position: 'top',
    },
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// TOOLTIP CONTEXT
// ═══════════════════════════════════════════════════════════════════════════════

interface TooltipContextValue {
  delay: number;
  defaultPosition: TooltipProps['position'];
  defaultVariant: TooltipProps['variant'];
}

const TooltipContext = createContext<TooltipContextValue | null>(null);

function useTooltipContext() {
  return useContext(TooltipContext);
}

// ═══════════════════════════════════════════════════════════════════════════════
// TOOLTIP PROPS
// ═══════════════════════════════════════════════════════════════════════════════

export interface TooltipProps extends Omit<HTMLMotionProps<'div'>, 'content'> {
  /** Tooltip content */
  content: ReactNode;
  /** Trigger element */
  children: ReactNode;
  /** Tooltip position */
  position?: 'top' | 'bottom' | 'left' | 'right' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end' | 'left-start' | 'left-end' | 'right-start' | 'right-end';
  /** Visual variant */
  variant?: VariantProps<typeof tooltipVariants>['variant'];
  /** Size variant */
  size?: VariantProps<typeof tooltipVariants>['size'];
  /** Trigger type */
  trigger?: 'hover' | 'click' | 'focus';
  /** Delay before showing (ms) */
  delay?: number;
  /** Disable tooltip */
  disabled?: boolean;
  /** Show arrow pointer */
  showArrow?: boolean;
  /** Trigger element className */
  className?: string;
  /** Tooltip className */
  tooltipClassName?: string;
}

// ═══════════════════════════════════════════════════════════════════════════════
// TOOLTIP COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(
  (props, _ref) => {
  
    // Get context values
    const context = useTooltipContext();

    const {
      content,
      children,
      position = context?.defaultPosition ?? 'top',
      variant = context?.defaultVariant ?? 'default',
      size = 'md',
      trigger = 'hover',
      delay = context?.delay ?? 300,
      disabled = false,
      showArrow = true,
      className,
      tooltipClassName,
    } = props;

    // State
    const [isVisible, setIsVisible] = useState(false);
    const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
    const [mounted, setMounted] = useState(false);

    // Refs
    const triggerRef = useRef<HTMLDivElement>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const tooltipId = useRef(`tooltip-${Math.random().toString(36).slice(2, 11)}`);

    // Accessibility: Reduced motion support
    const reducedMotion = usePrefersReducedMotion();
    const motionVariants = safeTooltipVariants(reducedMotion);

    // Portal mount check
    useEffect(() => {
  
      setMounted(true);
      return () => setMounted(false);
    }, []);

    // Position calculation
    const calculatePosition = useCallback(() => {
  
      if (!triggerRef.current || !tooltipRef.current) return;

      const triggerRect = triggerRef.current.getBoundingClientRect();
      const tooltipRect = tooltipRef.current.getBoundingClientRect();
      const offset = 8;

      let top = 0;
      let left = 0;

      // Base positions
      const basePositions = {
        top: {
          top: triggerRect.top - tooltipRect.height - offset,
          left: triggerRect.left + (triggerRect.width / 2) - (tooltipRect.width / 2),
        },
        bottom: {
          top: triggerRect.bottom + offset,
          left: triggerRect.left + (triggerRect.width / 2) - (tooltipRect.width / 2),
        },
        left: {
          top: triggerRect.top + (triggerRect.height / 2) - (tooltipRect.height / 2),
          left: triggerRect.left - tooltipRect.width - offset,
        },
        right: {
          top: triggerRect.top + (triggerRect.height / 2) - (tooltipRect.height / 2),
          left: triggerRect.right + offset,
        },
      };

      // Get base position
      const basePos = position.includes('-')
        ? basePositions[position.split('-')[0] as keyof typeof basePositions]
        : basePositions[position as keyof typeof basePositions];

      top = basePos.top;
      left = basePos.left;

      // Handle alignment (start/end)
      if (position.includes('-')) {
        const [, alignment] = position.split('-');

        if (position.startsWith('top') || position.startsWith('bottom')) {
          if (alignment === 'start') left = triggerRect.left;
          if (alignment === 'end') left = triggerRect.right - tooltipRect.width;
        } else if (position.startsWith('left') || position.startsWith('right')) {
          if (alignment === 'start') top = triggerRect.top;
          if (alignment === 'end') top = triggerRect.bottom - tooltipRect.height;
        }
      }

      // Viewport boundary checks
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      if (left + tooltipRect.width > viewportWidth) {
        left = viewportWidth - tooltipRect.width - 8;
      }
      if (left < 8) {
        left = 8;
      }
      if (top + tooltipRect.height > viewportHeight) {
        top = viewportHeight - tooltipRect.height - 8;
      }
      if (top < 8) {
        top = 8;
      }

      setTooltipPosition({ top, left });
    }, [position]);

    // Show/hide handlers
    const showTooltip = useCallback(() => {
  
      if (disabled) return;

      if (delay > 0) {
        timeoutRef.current = setTimeout(() => {
  
          setIsVisible(true);
        }, delay);
      } else {
        setIsVisible(true);
      }
    }, [disabled, delay]);

    const hideTooltip = useCallback(() => {
  
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      setIsVisible(false);
    }, []);

    // Position update effect
    useEffect(() => {
  
      if (isVisible) {
        setTimeout(calculatePosition, 0);
      }
    }, [isVisible, position, calculatePosition]);

    // Cleanup timeout on unmount
    useEffect(() => {
  
      return () => {
  
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
      };
    }, []);

    // Event handlers
    const handleMouseEnter = () => {
  
      if (trigger === 'hover') showTooltip();
    };

    const handleMouseLeave = () => {
  
      if (trigger === 'hover') hideTooltip();
    };

    const handleClick = () => {
  
      if (trigger === 'click') {
        if (isVisible) {
          hideTooltip();
        } else {
          showTooltip();
        }
      }
    };

    const handleFocus = () => {
  
      if (trigger === 'focus' || trigger === 'hover') showTooltip();
    };

    const handleBlur = () => {
  
      if (trigger === 'focus' || trigger === 'hover') hideTooltip();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
  
      if (e.key === 'Escape' && isVisible) {
        hideTooltip();
      }
    };

    // Arrow component
    const Arrow = () => {
  
      if (!showArrow) return null;

      const arrowClasses = {
        top: 'bottom-[-4px] left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-b-transparent border-t-current',
        bottom: 'top-[-4px] left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-t-transparent border-b-current',
        left: 'right-[-4px] top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-r-transparent border-l-current',
        right: 'left-[-4px] top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-l-transparent border-r-current',
      };

      const basePosition = position.includes('-') ? position.split('-')[0] : position;

      return (
        <div
          className={cn(
            'absolute w-0 h-0 border-4',
            arrowClasses[basePosition as keyof typeof arrowClasses],
            'border-current opacity-80'
          )}
          style={{
            filter: variant === 'glass' ? 'none' : 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.1))',
          }}
          aria-hidden="true"
        />
      );
    };

    // Tooltip content with portal
    const tooltipContent = (
      <AnimatePresence>
        {isVisible && (
          <motion.div
            ref={tooltipRef}
            id={tooltipId.current}
            role="tooltip"
            initial={motionVariants.initial}
            animate={motionVariants.animate}
            exit={motionVariants.exit}
            transition={motionVariants.transition}
            className={cn(
              tooltipVariants({
                variant,
                size,
                position: (position.includes('-') ? position.split('-')[0] : position) as 'top' | 'bottom' | 'left' | 'right',
              }),
              tooltipClassName
            )}
            style={{
              top: tooltipPosition.top,
              left: tooltipPosition.left,
            }}
          >
            {content}
            <Arrow />
          </motion.div>
        )}
      </AnimatePresence>
    );

    return (
      <>
        <div
          ref={triggerRef}
          className={cn('inline-block', className)}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onClick={handleClick}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          tabIndex={trigger === 'focus' ? 0 : undefined}
          aria-describedby={isVisible ? tooltipId.current : undefined}
        >
          {children}
        </div>

        {mounted && createPortal(tooltipContent, document.body)}
      </>
    );
  }
);

Tooltip.displayName = 'Tooltip';

// ═══════════════════════════════════════════════════════════════════════════════
// TOOLTIP PROVIDER
// ═══════════════════════════════════════════════════════════════════════════════

export interface TooltipProviderProps {
  children: ReactNode;
  /** Default delay for all tooltips (ms) */
  delay?: number;
  /** Default position for all tooltips */
  defaultPosition?: TooltipProps['position'];
  /** Default variant for all tooltips */
  defaultVariant?: TooltipProps['variant'];
}

export function TooltipProvider({
  children,
  delay = 300,
  defaultPosition = 'top',
  defaultVariant = 'default',
}: TooltipProviderProps) {
  const value: TooltipContextValue = {
    delay,
    defaultPosition,
    defaultVariant,
  };

  return (
    <TooltipContext.Provider value={value}>
      {children}
    </TooltipContext.Provider>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// USE TOOLTIP HOOK
// ═══════════════════════════════════════════════════════════════════════════════

export interface UseTooltipOptions {
  content: ReactNode;
  position?: TooltipProps['position'];
  variant?: TooltipProps['variant'];
  trigger?: TooltipProps['trigger'];
  delay?: number;
  disabled?: boolean;
}

export interface UseTooltipReturn {
  /** Props to spread on the Tooltip component */
  tooltipProps: UseTooltipOptions;
  /** Manually show the tooltip */
  show: () => void;
  /** Manually hide the tooltip */
  hide: () => void;
  /** Toggle tooltip visibility */
  toggle: () => void;
  /** Current visibility state */
  isVisible: boolean;
}

export function useTooltip(options: UseTooltipOptions): UseTooltipReturn {
  const [isVisible, setIsVisible] = useState(false);

  const show = useCallback(() => setIsVisible(true), []);
  const hide = useCallback(() => setIsVisible(false), []);
  const toggle = useCallback(() => setIsVisible((prev) => !prev), []);

  return {
    tooltipProps: {
      ...options,
      disabled: options.disabled || isVisible,
    },
    show,
    hide,
    toggle,
    isVisible,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export { Tooltip, tooltipVariants };
