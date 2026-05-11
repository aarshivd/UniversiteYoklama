'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { motion } from 'framer-motion';
import { BookOpen, Users, TrendingUp, Activity } from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import { Skeleton } from '@/components/atoms/Skeleton';
import type { TeacherStatistics } from '../types';
import type { TeacherPerformance } from '@/types/dashboard.types';

interface StatsGridProps {
  readonly statistics: TeacherStatistics | null;
  readonly performance?: TeacherPerformance | null;
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

export default function StatsGrid({
  statistics,
  performance,
  isLoading,
  reducedMotion = false,
}: Readonly<StatsGridProps>) {
  const { t } = useTranslation();
  const itemVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

  if (isLoading || !statistics) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-busy="true">
        {[...Array(4)].map((_, i) => (
          <Skeleton
            key={i}
            variant="card"
            height="112px"
            className="rounded-2xl"
          />
        ))}
      </div>
    );
  }

  const getAttendanceVariant = (rate: number) => {
  
    if (rate >= 80) return 'gradient' as const;
    if (rate >= 60) return 'gold' as const;
    return 'orange' as const;
  };

  const trendValue = performance
    ? performance.trendDirection === 'down'
      ? -performance.trendPercentage
      : performance.trendPercentage
    : 0;

  const stats = [
    {
      title: t('dashboard.totalCourses'),
      value: statistics.totalCourses.toString(),
      subtitle: t('dashboard.sessionsToday', { count: statistics.todaySessions }),
      icon: BookOpen,
      variant: 'navy' as const,
    },
    {
      title: t('dashboard.totalStudents'),
      value: statistics.totalStudents.toString(),
      subtitle: t('dashboard.allStudents'),
      icon: Users,
      variant: 'turquoise' as const,
    },
    {
      title: t('dashboard.avgAttendance'),
      value: `%${statistics.averageAttendanceRate.toFixed(1)}`,
      subtitle: t('dashboard.thisSemester'),
      icon: TrendingUp,
      variant: getAttendanceVariant(statistics.averageAttendanceRate),
      trend: performance ? {
        value: parseFloat(trendValue.toFixed(1)),
        label: t('dashboard.vsPrevMonth'),
      } : undefined,
    },
    {
      title: t('dashboard.activeSessions'),
      value: statistics.activeSessionsCount.toString(),
      subtitle: statistics.activeSessionsCount > 0 ? t('dashboard.nowActive') : t('dashboard.noActiveSessionsNow'),
      icon: Activity,
      variant: statistics.activeSessionsCount > 0 ? 'orange' as const : 'navy' as const,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.title}
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          transition={reducedMotion ? { duration: 0 } : { delay: index * 0.1 }}
          className="h-full"
        >
          <StatCard {...stat} />
        </motion.div>
      ))}
    </div>
  );
}

