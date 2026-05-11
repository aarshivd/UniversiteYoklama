'use client';

import { Calendar, CheckCircle, TrendingUp, Users } from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import type { SessionStatsSummary } from '../types';

interface SessionStatsProps {
  readonly stats: SessionStatsSummary;
}

export default function SessionStats({ stats }: Readonly<SessionStatsProps>) {
  return (
    <section aria-label="Oturum istatistikleri">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          variant="navy"
          title="Toplam Oturum"
          value={stats.totalSessions}
          icon={Calendar}
        />
        <StatCard
          variant="turquoise"
          title="Tamamlanan"
          value={stats.completedSessions}
          icon={CheckCircle}
        />
        <StatCard
          variant="gold"
          title="Ort. Katılım"
          value={`%${stats.averageAttendanceRate.toFixed(0)}`}
          icon={TrendingUp}
        />
        <StatCard
          variant="orange"
          title="Toplam Katılım"
          value={stats.totalStudentsAttended}
          icon={Users}
        />
      </div>
    </section>
  );
}

