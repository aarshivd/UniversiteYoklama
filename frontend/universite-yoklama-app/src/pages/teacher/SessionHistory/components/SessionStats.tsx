'use client';

import { Calendar, CheckCircle, TrendingUp, Users } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { SessionStatsSummary } from '../types';

interface SessionStatsProps {
  readonly stats: SessionStatsSummary;
}

export default function SessionStats({ stats }: Readonly<SessionStatsProps>) {
  const statItems = [
    {
      label: 'Toplam Oturum',
      value: stats.totalSessions,
      icon: Calendar,
      color: 'text-mtu-turquoise-400',
      bgColor: 'bg-mtu-turquoise-500/10',
    },
    {
      label: 'Tamamlanan',
      value: stats.completedSessions,
      icon: CheckCircle,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
    },
    {
      label: 'Ort. Katılım',
      value: `%${stats.averageAttendanceRate.toFixed(0)}`,
      icon: TrendingUp,
      color: stats.averageAttendanceRate >= 70 ? 'text-emerald-400' : 'text-amber-400',
      bgColor: stats.averageAttendanceRate >= 70 ? 'bg-emerald-500/10' : 'bg-amber-500/10',
    },
    {
      label: 'Toplam Katılım',
      value: stats.totalStudentsAttended,
      icon: Users,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
    },
  ];

  return (
    <section aria-label="Oturum istatistikleri">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.label}
              className={cn('p-4 rounded-xl border border-white/10', item.bgColor)}
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white/5">
                  <Icon className={cn('w-5 h-5', item.color)} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs text-mtu-gray-400">{item.label}</p>
                  <p className={cn('text-xl font-bold', item.color)}>{item.value}</p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
