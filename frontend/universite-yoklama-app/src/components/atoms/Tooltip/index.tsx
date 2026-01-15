'use client';

import { forwardRef, useState, useRef, useEffect, useCallback } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { motion, AnimatePresence, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/utils/cn';
import { createPortal } from 'react-dom';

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

export interface TooltipProps extends Omit<HTMLMotionProps<'div'>, 'content'> {
  content: React.ReactNode;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end' | 'left-start' | 'left-end' | 'right-start' | 'right-end';
  variant?: VariantProps<typeof tooltipVariants>['variant'];
  size?: VariantProps<typeof tooltipVariants>['size'];
  trigger?: 'hover' | 'click' | 'focus';
  delay?: number;
  disabled?: boolean;
  showArrow?: boolean;
  className?: string;
  tooltipClassName?: string;
}

const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(
  ({
    content,
    children,
    position = 'top',
    variant = 'default',
    size = 'md',
    trigger = 'hover',
    delay = 300,
    disabled = false,
    showArrow = true,
    className,
    tooltipClassName
  }, _ref) => {
    const [isVisible, setIsVisible] = useState(false);
    const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
    const triggerRef = useRef<HTMLDivElement>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [mounted, setMounted] = useState(false);

    // Portal için mount kontrolü
    useEffect(() => {
      setMounted(true);
      return () => setMounted(false);
    }, []);

    const calculatePosition = useCallback(() => {
      if (!triggerRef.current || !tooltipRef.current) return;

      const triggerRect = triggerRef.current.getBoundingClientRect();
      const tooltipRect = tooltipRef.current.getBoundingClientRect();
      const offset = 8; // Tooltip ile trigger arası mesafe

      let top = 0;
      let left = 0;

      // Ana pozisyonlar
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

      // Temel pozisyon
      const basePosition = position.includes('-')
        ? basePositions[position.split('-')[0] as keyof typeof basePositions]
        : basePositions[position as keyof typeof basePositions];

      top = basePosition.top;
      left = basePosition.left;

      // Alt pozisyon ayarı (start/end)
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

      // Ekran sınırları kontrolü
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      // Sağ kenar kontrolü
      if (left + tooltipRect.width > viewportWidth) {
        left = viewportWidth - tooltipRect.width - 8;
      }

      // Sol kenar kontrolü
      if (left < 8) {
        left = 8;
      }

      // Alt kenar kontrolü
      if (top + tooltipRect.height > viewportHeight) {
        top = viewportHeight - tooltipRect.height - 8;
      }

      // Üst kenar kontrolü
      if (top < 8) {
        top = 8;
      }

      setTooltipPosition({ top, left });
    }, [position]);

    const showTooltip = () => {
      if (disabled) return;

      if (delay > 0) {
        timeoutRef.current = setTimeout(() => {
          setIsVisible(true);
        }, delay);
      } else {
        setIsVisible(true);
      }
    };

    const hideTooltip = () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      setIsVisible(false);
    };

    // Pozisyon hesaplama
    useEffect(() => {
      if (isVisible) {
        // Tooltip görünür olduktan sonra pozisyon hesapla
        setTimeout(calculatePosition, 0);
      }
    }, [isVisible, position, calculatePosition]);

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
      if (trigger === 'focus') showTooltip();
    };

    const handleBlur = () => {
      if (trigger === 'focus') hideTooltip();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Escape' && isVisible) {
        hideTooltip();
      }
    };

    // Arrow element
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
        />
      );
    };

    const tooltipContent = (
      <AnimatePresence>
        {isVisible && (
          <motion.div
            ref={tooltipRef}
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{
              duration: 0.15,
              ease: [0.16, 1, 0.3, 1],
            }}
            className={cn(
              tooltipVariants({ variant, size, position: position as 'top' | 'bottom' | 'left' | 'right' }),
              tooltipClassName
            )}
            style={{
              top: tooltipPosition.top,
              left: tooltipPosition.left,
            }}
            role="tooltip"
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
          aria-describedby={isVisible ? 'tooltip' : undefined}
        >
          {children}
        </div>

        {/* Portal kullanarak tooltip'i document.body'ye monte et */}
        {mounted && createPortal(tooltipContent, document.body)}
      </>
    );
  }
);

Tooltip.displayName = 'Tooltip';

// TooltipProvider - Global tooltip yönetimi için
export interface TooltipProviderProps {
  children: React.ReactNode;
  delay?: number;
  defaultPosition?: TooltipProps['position'];
  defaultVariant?: TooltipProps['variant'];
}

export function TooltipProvider({
  children,
  delay: _delay = 300,
  defaultPosition: _defaultPosition = 'top',
  defaultVariant: _defaultVariant = 'default',
}: TooltipProviderProps) {
  // Context ile global ayarları sağlayabiliriz
  // Şimdilik sadece wrapper olarak kullanıyoruz
  return <>{children}</>;
}

// Hook versiyonu - daha kolay kullanım için
export interface UseTooltipOptions {
  content: React.ReactNode;
  position?: TooltipProps['position'];
  variant?: TooltipProps['variant'];
  trigger?: TooltipProps['trigger'];
  delay?: number;
  disabled?: boolean;
}

export function useTooltip(options: UseTooltipOptions) {
  return {
    tooltipProps: options,
  };
}

export { tooltipVariants };
