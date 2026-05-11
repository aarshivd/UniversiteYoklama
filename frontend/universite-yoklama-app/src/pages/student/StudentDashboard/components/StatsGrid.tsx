'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { motion } from 'framer-motion';
import { BookOpen, TrendingUp, AlertTriangle, CalendarCheck } from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { StudentStatistics } from '../types';

interface StatsGridProps {
  readonly statistics: StudentStatistics;
}

export default function StatsGrid({ statistics }: Readonly<StatsGridProps>) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();

  const getAttendanceVariant = (rate: number) => {
  
    if (rate >= 80) return 'turquoise' as const;
    if (rate >= 60) return 'gold' as const;
    return 'danger' as const;
  };

  const stats = [
    {
      title: t('dashboard.totalCourses'),
      value: statistics.totalCourses.toString(),
      subtitle: t('dashboard.sessionsToday', { count: statistics.todayScheduleCount }),
      icon: BookOpen,
      variant: 'navy' as const,
    },
    {
      title: t('dashboard.attendanceRateTitle'),
      value: `%${statistics.attendanceRate.toFixed(1)}`,
      subtitle: `${statistics.attendedSessions}/${statistics.totalSessions}`,
      icon: TrendingUp,
      variant: getAttendanceVariant(statistics.attendanceRate),
    },
    {
      title: t('dashboard.riskyCoursesTitle'),
      value: statistics.coursesAtRisk.toString(),
      subtitle: statistics.coursesAtRisk > 0 ? t('dashboard.needsAttention') : t('dashboard.noIssues'),
      icon: AlertTriangle,
      variant: statistics.coursesAtRisk > 0 ? ('danger' as const) : ('success' as const),
    },
    {
      title: t('dashboard.todayCoursesTitle'),
      value: statistics.todayScheduleCount.toString(),
      subtitle: t('dashboard.inScheduleToday'),
      icon: CalendarCheck,
      variant: statistics.todayScheduleCount > 0 ? ('gold' as const) : ('default' as const),
    },
  ];

  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6"
      role="region"
      aria-label={t('dashboard.statistics')}
    >
      {stats.map((stat, index) => (
        <motion.div
          key={stat.title}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0 } : { delay: index * 0.1 }}
        >
          <StatCard
            title={stat.title}
            value={stat.value}
            subtitle={stat.subtitle}
            icon={stat.icon}
            variant={stat.variant}
          />
        </motion.div>
      ))}
    </div>
  );
}

