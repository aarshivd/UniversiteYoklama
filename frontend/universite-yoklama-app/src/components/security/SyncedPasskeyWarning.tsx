

import { ShieldAlert, Info } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

interface SyncedPasskeyWarningProps {
  variant?: 'info' | 'warning';
  compact?: boolean;
}

export default function SyncedPasskeyWarning({
  variant = 'info',
  compact = false,
}: Readonly<SyncedPasskeyWarningProps>) {
  const { t } = useTranslation();

  const Icon = variant === 'warning' ? ShieldAlert : Info;
  const colorClass = variant === 'warning'
    ? 'border-mtu-orange-300 bg-mtu-orange-50 text-mtu-orange-900 dark:border-mtu-orange-500/40 dark:bg-mtu-orange-900/20 dark:text-mtu-orange-200'
    : 'border-mtu-turquoise-300 bg-mtu-turquoise-50 text-mtu-turquoise-900 dark:border-mtu-turquoise-500/40 dark:bg-mtu-turquoise-900/20 dark:text-mtu-turquoise-100';

  return (
    <div
      role="status"
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${colorClass}`}
    >
      <Icon className="w-5 h-5 shrink-0 mt-0.5" />
      <div className="flex-1 space-y-1">
        <p className="font-medium">
          {t('common.syncedPasskeyTitle')}
        </p>
        {!compact && (
          <p className="text-xs opacity-90 leading-relaxed">
            {t('common.syncedPasskeyDesc')}
          </p>
        )}
      </div>
    </div>
  );
}

