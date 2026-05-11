import type { ReactNode } from 'react';
import { Info, CheckCircle, AlertTriangle, AlertOctagon, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

export type InfoBannerVariant = 'info' | 'success' | 'warning' | 'danger';

interface InfoBannerProps {
  variant?: InfoBannerVariant;
  title?: string;
  children: ReactNode;
  icon?: LucideIcon;
  dismissible?: boolean;
  onDismiss?: () => void;
  className?: string;
  /** Custom role override. Default: `alert` for danger/warning, `status` otherwise. */
  role?: 'alert' | 'status' | 'note';
}

const variantClasses: Record<InfoBannerVariant, string> = {
  info: 'bg-mtu-turquoise-50/80 border-mtu-turquoise-300/60 text-mtu-turquoise-900 dark:bg-mtu-turquoise-500/10 dark:border-mtu-turquoise-500/30 dark:text-mtu-turquoise-200',
  success: 'bg-mtu-turquoise-50/80 border-mtu-turquoise-300/60 text-mtu-turquoise-900 dark:bg-mtu-turquoise-500/10 dark:border-mtu-turquoise-500/30 dark:text-mtu-turquoise-200',
  warning: 'bg-mtu-gold-50/80 border-mtu-gold-300/60 text-mtu-gold-900 dark:bg-mtu-gold-500/10 dark:border-mtu-gold-500/30 dark:text-mtu-gold-200',
  danger: 'bg-mtu-orange-50/80 border-mtu-orange-300/60 text-mtu-orange-900 dark:bg-mtu-orange-500/10 dark:border-mtu-orange-500/30 dark:text-mtu-orange-200',
};

const variantIconColor: Record<InfoBannerVariant, string> = {
  info: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
  success: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
  warning: 'text-mtu-gold-600 dark:text-mtu-gold-400',
  danger: 'text-mtu-orange-600 dark:text-mtu-orange-400',
};

const defaultIcon: Record<InfoBannerVariant, LucideIcon> = {
  info: Info,
  success: CheckCircle,
  warning: AlertTriangle,
  danger: AlertOctagon,
};

export function InfoBanner({
  variant = 'info',
  title,
  children,
  icon,
  dismissible = false,
  onDismiss,
  className,
  role,
}: InfoBannerProps) {
  const Icon = icon ?? defaultIcon[variant];
  const computedRole = role ?? (variant === 'danger' || variant === 'warning' ? 'alert' : 'status');

  return (
    <div
      role={computedRole}
      className={cn(
        'rounded-xl border p-4 flex items-start gap-3 backdrop-blur-sm',
        variantClasses[variant],
        className,
      )}
    >
      <Icon className={cn('w-5 h-5 shrink-0 mt-0.5', variantIconColor[variant])} aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold mb-1 text-sm">{title}</p>}
        <div className="text-sm leading-relaxed">{children}</div>
      </div>
      {dismissible && onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Kapat"
          className={cn(
            'shrink-0 p-1 rounded-md transition-colors min-w-[24px] min-h-[24px] flex items-center justify-center',
            'hover:bg-black/5 dark:hover:bg-white/10',
            variantIconColor[variant],
          )}
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
