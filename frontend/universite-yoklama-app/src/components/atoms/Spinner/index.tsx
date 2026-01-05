'use client';

import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'default' | 'primary' | 'white' | 'muted';
  className?: string;
}

const sizeClasses = {
  xs: 'w-3 h-3',
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
  xl: 'w-12 h-12',
};

const variantClasses = {
  default: 'text-mtu-navy-600 dark:text-mtu-gray-300',
  primary: 'text-mtu-turquoise-500',
  white: 'text-white',
  muted: 'text-mtu-gray-400',
};

export const Spinner = forwardRef<SVGSVGElement, SpinnerProps>(
  ({ size = 'md', variant = 'default', className }, ref) => {
    return (
      <Loader2
        ref={ref}
        className={cn(
          'animate-spin',
          sizeClasses[size],
          variantClasses[variant],
          className
        )}
        aria-label="Yükleniyor"
      />
    );
  }
);

Spinner.displayName = 'Spinner';

// Full page loading overlay
export interface LoadingOverlayProps {
  isLoading: boolean;
  message?: string;
  fullScreen?: boolean;
}

export function LoadingOverlay({ isLoading, message, fullScreen = false }: LoadingOverlayProps) {
  if (!isLoading) return null;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-4',
        'bg-white/80 dark:bg-mtu-navy-900/80 backdrop-blur-sm',
        fullScreen ? 'fixed inset-0 z-50' : 'absolute inset-0 rounded-xl'
      )}
      role="status"
      aria-live="polite"
    >
      <Spinner size="lg" variant="primary" />
      {message && (
        <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{message}</p>
      )}
    </div>
  );
}

// Inline loading (for buttons, etc.)
export function InlineSpinner({ className }: { className?: string }) {
  return <Spinner size="sm" className={cn('-ml-1 mr-2', className)} />;
}

