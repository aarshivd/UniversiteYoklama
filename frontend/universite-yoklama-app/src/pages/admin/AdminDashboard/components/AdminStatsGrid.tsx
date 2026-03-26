'use client';

import { motion } from 'framer-motion';
import {
  Users,
  UserCheck,
  BookOpen,
  Building2,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { AdminDepartmentStatistics } from '../types';
import { useTranslation } from '@/hooks/useTranslation';

interface AdminStatsGridProps {
  statistics: AdminDepartmentStatistics | undefined;
}

export default function AdminStatsGrid({
  statistics,
}: AdminStatsGridProps) {
  const { t } = useTranslation();
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

  if (!statistics) {
    return <StatsGridSkeleton />;
  }

  const stats = [
    {
      title: t('dashboard.totalStudents'),
      value: statistics.totalStudents.toLocaleString('tr-TR'),
      icon: Users,
      variant: 'default' as const,
    },
    {
      title: t('dashboard.totalTeachers'),
      value: statistics.totalTeachers.toLocaleString('tr-TR'),
      icon: UserCheck,
      variant: 'gold' as const,
    },
    {
      title: t('dashboard.totalCourses'),
      value: statistics.totalCourses.toLocaleString('tr-TR'),
      icon: BookOpen,
      variant: 'navy' as const,
    },
    {
      title: t('dashboard.totalClassrooms'),
      value: statistics.totalClassrooms.toLocaleString('tr-TR'),
      icon: Building2,
      variant: 'orange' as const,
    },
    {
      title: t('dashboard.activeSessions'),
      value: statistics.activeSessions.toString(),
      subtitle: t('dashboard.noActiveSessions'),
      icon: Calendar,
      variant: 'turquoise' as const,
    },
    {
      title: t('dashboard.weeklyAttendance'),
      value: `%${statistics.weeklyAttendanceRate.toFixed(1)}`,
      icon: TrendingUp,
      variant: 'gradient' as const,
      trend: {
        value: statistics.weeklyAttendanceRate >= statistics.monthlyAttendanceRate ? 2 : -2,
        label: t('dashboard.monthlyAvg'),
      },
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-3 lg:gap-4">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.title}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
        >
          <StatCard {...stat} />
        </motion.div>
      ))}
    </div>
  );
}

const skeletonColors = [
  'bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/5 border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/10',
  'bg-mtu-gold-50/40 dark:bg-mtu-gold-500/5 border-mtu-gold-200/30 dark:border-mtu-gold-500/10',
  'bg-mtu-navy-50/40 dark:bg-mtu-navy-500/5 border-mtu-navy-200/30 dark:border-mtu-navy-500/10',
  'bg-mtu-orange-50/40 dark:bg-mtu-orange-500/5 border-mtu-orange-200/30 dark:border-mtu-orange-500/10',
  'bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-500/5 border-mtu-turquoise-200/20 dark:border-mtu-turquoise-500/10',
  'bg-mtu-navy-50/30 dark:bg-mtu-navy-500/5 border-mtu-navy-200/20 dark:border-mtu-navy-500/10',
];

function StatsGridSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-3 lg:gap-4">
      {skeletonColors.map((color, i) => (
        <div
          key={i}
          className={`h-32 rounded-2xl animate-pulse border backdrop-blur-sm ${color}`}
        />
      ))}
    </div>
  );
}
