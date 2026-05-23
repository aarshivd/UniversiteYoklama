'use client';

import { useQuery } from '@tanstack/react-query';
import { Activity, CheckCircle2, AlertTriangle, XCircle, Loader2 } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { healthApi, type HealthStatus, type HealthSummary } from '@/services/api/healthApi';
import { cn } from '@/utils/cn';

interface SystemHealthCardProps {
  variant?: 'live' | 'ready';
  className?: string;
}

const statusColor: Record<HealthStatus, string> = {
  Healthy: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800',
  Degraded: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800',
  Unhealthy: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800',
};

function StatusIcon({ status, size = 18 }: { status: HealthStatus; size?: number }) {
  if (status === 'Healthy') return <CheckCircle2 size={size} />;
  if (status === 'Degraded') return <AlertTriangle size={size} />;
  return <XCircle size={size} />;
}

export default function SystemHealthCard({
  variant = 'ready',
  className,
}: SystemHealthCardProps) {
  const { data, isLoading, error } = useQuery<HealthSummary>({
    queryKey: ['system-health', variant],
    queryFn: () => (variant === 'live' ? healthApi.getLive() : healthApi.getReady()),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
    retry: false,
    staleTime: 15_000,
  });

  return (
    <GlassCard className={cn('p-4', className)}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          <h3 className="text-sm font-semibold text-mtu-navy-800 dark:text-mtu-gray-200">
            Sistem Sağlığı ({variant === 'live' ? 'Liveness' : 'Readiness'})
          </h3>
        </div>
        {isLoading && <Loader2 className="w-4 h-4 animate-spin text-mtu-gray-400" />}
        {data && (
          <div className={cn(
            'flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold',
            statusColor[data.status],
          )}>
            <StatusIcon status={data.status} size={14} />
            <span>{data.status}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
          <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Sistem sağlığı alınamadı: {(error as Error).message}</span>
        </div>
      )}

      {data && (
        <div className="space-y-1.5">
          {Object.entries(data.entries).map(([name, entry]) => (
            <div
              key={name}
              className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md bg-mtu-navy-50/40 dark:bg-mtu-navy-800/30"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className={cn('flex items-center justify-center w-5 h-5 rounded-full', statusColor[entry.status])}>
                  <StatusIcon status={entry.status} size={12} />
                </div>
                <span className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-gray-300 capitalize">
                  {name}
                </span>
                {entry.description && (
                  <span className="text-[11px] text-mtu-gray-500 dark:text-mtu-gray-500 truncate">
                    — {entry.description}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-mtu-gray-500 dark:text-mtu-gray-500 shrink-0">
                {Math.round(entry.durationMs)} ms
              </span>
            </div>
          ))}
          <div className="text-[11px] text-mtu-gray-500 dark:text-mtu-gray-500 text-right mt-2">
            Toplam: {Math.round(data.totalDurationMs)} ms · 30 sn'de bir yenilenir
          </div>
        </div>
      )}
    </GlassCard>
  );
}
