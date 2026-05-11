'use client';

import { BookOpen, Users, Calendar, TrendingUp, AlertTriangle, UserX } from 'lucide-react';
import { Skeleton } from '@/components/atoms/Skeleton';
import { StatCard } from '@/components/molecules/StatCard';
import { useTranslation } from '@/hooks/useTranslation';
import type { ReportSummary as ReportSummaryType } from '../types';

interface ReportSummaryProps {
  readonly summary: ReportSummaryType;
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

export default function ReportSummary({
  summary,
  isLoading = false,
}: Readonly<ReportSummaryProps>) {
  const { t } = useTranslation();
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3" aria-busy="true">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={`skeleton-${i}`} variant="card" height="96px" className="rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <section aria-label={t('report.statsLabel')}>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          variant="turquoise"
          title={t('report.totalCourses')}
          value={summary.totalCourses}
          icon={BookOpen}
        />
        <StatCard
          variant="navy"
          title={t('report.totalStudents')}
          value={summary.totalStudents}
          icon={Users}
        />
        <StatCard
          variant="gold"
          title={t('report.totalSessions')}
          value={summary.totalSessions}
          icon={Calendar}
        />
        <StatCard
          variant="turquoise"
          title={t('report.avgAttendance')}
          value={`%${summary.averageAttendanceRate.toFixed(0)}`}
          icon={TrendingUp}
        />
        <StatCard
          variant="orange"
          title={t('report.coursesAtRisk')}
          value={summary.coursesAtRisk}
          icon={AlertTriangle}
        />
        <StatCard
          variant="orange"
          title={t('report.studentsAtRisk')}
          value={summary.studentsAtRisk}
          icon={UserX}
        />
      </div>
    </section>
  );
}

