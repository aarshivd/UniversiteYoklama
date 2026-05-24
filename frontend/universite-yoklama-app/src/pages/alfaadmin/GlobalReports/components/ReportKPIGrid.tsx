'use client';


import {
  Calendar,
  ClipboardList,
  TrendingUp,
  AlertTriangle,
  BookOpen,
} from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import { useTranslation } from '@/hooks/useTranslation';
import type { AttendanceSummaryStats } from '../types';

interface ReportKPIGridProps {
  stats: AttendanceSummaryStats;
  isLoading?: boolean;
}

const SKELETON_COLORS = [
  'bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/5 border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/10',
  'bg-mtu-navy-50/40 dark:bg-mtu-navy-500/5 border border-mtu-navy-200/30 dark:border-mtu-navy-500/10',
  'bg-mtu-gold-50/40 dark:bg-mtu-gold-500/5 border border-mtu-gold-200/30 dark:border-mtu-gold-500/10',
  'bg-mtu-orange-50/40 dark:bg-mtu-orange-500/5 border border-mtu-orange-200/30 dark:border-mtu-orange-500/10',
  'bg-mtu-navy-50/30 dark:bg-mtu-navy-500/5 border border-mtu-navy-200/20 dark:border-mtu-navy-500/10',
];

export default function ReportKPIGrid({ stats, isLoading }: ReportKPIGridProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {SKELETON_COLORS.map((color, i) => (
          <div key={i} className={`rounded-2xl p-6 animate-pulse backdrop-blur-sm ${color}`}>
            <div className="h-4 bg-mtu-gray-200/60 dark:bg-white/10 rounded w-20 mb-3" />
            <div className="h-8 bg-mtu-gray-200/60 dark:bg-white/10 rounded w-16" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      <StatCard
        title={t('report.totalSessions')}
        value={stats.totalSessions}
        icon={Calendar}
        variant="turquoise"
        subtitle={t('report.totalSessionsSubtitle')}
      />
      <StatCard
        title={t('report.attendanceRecords')}
        value={stats.totalAttendanceRecords.toLocaleString('tr-TR')}
        icon={ClipboardList}
        variant="navy"
        subtitle={t('report.attendanceRecordsSubtitle')}
      />
      <StatCard
        title={t('report.attendanceRate')}
        value={`%${stats.overallAttendanceRate.toFixed(1)}`}
        icon={TrendingUp}
        variant="gold"
        subtitle={t('report.attendanceRateSubtitle')}
      />
      <StatCard
        title={t('report.studentsAtRisk')}
        value={stats.totalStudentsAtRisk}
        icon={AlertTriangle}
        variant="orange"
        subtitle={t('report.studentsAtRiskSubtitle')}
      />
      <StatCard
        title={t('report.activeCoursesTitle')}
        value={stats.totalCourses}
        icon={BookOpen}
        variant="gradient"
        subtitle={t('report.activeCoursesSubtitle')}
      />
    </div>
  );
}

