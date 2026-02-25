'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// SYSTEM HEALTH FOOTER — 3 colorful attendance metrics with last updated time
// ═══════════════════════════════════════════════════════════════════════════════

import {
  ClipboardList,
  Clock,
  Activity,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import type { SystemStatistics } from '@/types/admin.types';

interface SystemHealthFooterProps {
  statistics?: SystemStatistics | null;
  isLoading?: boolean;
}

interface MetricItem {
  icon: typeof ClipboardList;
  label: string;
  value: string | number;
  borderColor: string;
  bgColor: string;
  iconColor: string;
  iconBg: string;
}

export default function SystemHealthFooter({ statistics, isLoading }: SystemHealthFooterProps) {
  if (isLoading || !statistics) {
    return (
      <GlassCard variant="light" padding="md">
        <div className="flex items-center gap-2 mb-4 animate-pulse">
          <div className="w-5 h-5 rounded bg-mtu-navy-100/50 dark:bg-white/10" />
          <div className="h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-40" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-pulse">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 bg-mtu-navy-50/30 dark:bg-white/5 rounded-xl" />
          ))}
        </div>
      </GlassCard>
    );
  }

  const metrics: MetricItem[] = [
    {
      icon: ClipboardList,
      label: 'Yoklama Kaydı',
      value: statistics.totalAttendanceRecords.toLocaleString('tr-TR'),
      borderColor: 'border-l-mtu-navy-500',
      bgColor: 'bg-mtu-navy-50/40 dark:bg-mtu-navy-500/10',
      iconColor: 'text-mtu-navy-600 dark:text-mtu-navy-400',
      iconBg: 'bg-mtu-navy-100/80 dark:bg-mtu-navy-500/20',
    },
    {
      icon: Activity,
      label: 'Genel Katılım',
      value: `%${statistics.overallAttendanceRate.toFixed(1)}`,
      borderColor: 'border-l-mtu-turquoise-500',
      bgColor: 'bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/10',
      iconColor: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
      iconBg: 'bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/20',
    },
    {
      icon: Clock,
      label: 'Son Güncelleme',
      value: new Date(statistics.lastUpdated).toLocaleString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      borderColor: 'border-l-mtu-gold-500',
      bgColor: 'bg-mtu-gold-50/40 dark:bg-mtu-gold-500/10',
      iconColor: 'text-mtu-gold-600 dark:text-mtu-gold-400',
      iconBg: 'bg-mtu-gold-100/80 dark:bg-mtu-gold-500/20',
    },
  ];

  return (
    <GlassCard variant="light" padding="md">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10">
          <Activity className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <h3 className="text-sm font-medium text-mtu-navy-900 dark:text-white">Sistem Durumu</h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className={`flex items-center gap-3 p-4 rounded-xl border-l-4 ${metric.borderColor} ${metric.bgColor} border border-mtu-navy-100/30 dark:border-white/10`}
          >
            <div className={`p-2 rounded-lg ${metric.iconBg} flex-shrink-0`}>
              <metric.icon className={`w-4 h-4 ${metric.iconColor}`} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{metric.label}</p>
              <p className="text-sm font-semibold text-mtu-navy-900 dark:text-white truncate">
                {metric.value}
              </p>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
