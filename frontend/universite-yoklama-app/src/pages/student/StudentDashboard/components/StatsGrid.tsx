'use client';

import { motion } from 'framer-motion';
import { BookOpen, TrendingUp, AlertTriangle, CalendarCheck } from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { StudentStatistics } from '../types';

interface StatsGridProps {
  readonly statistics: StudentStatistics;
}

export default function StatsGrid({ statistics }: Readonly<StatsGridProps>) {
  const reducedMotion = usePrefersReducedMotion();

  const getAttendanceVariant = (rate: number) => {
    if (rate >= 80) return 'turquoise' as const;
    if (rate >= 60) return 'gold' as const;
    return 'danger' as const;
  };

  const stats = [
    {
      title: 'Toplam Ders',
      value: statistics.totalCourses.toString(),
      subtitle: `${statistics.todayScheduleCount} ders bugün`,
      icon: BookOpen,
      variant: 'navy' as const,
    },
    {
      title: 'Katılım Oranı',
      value: `%${statistics.attendanceRate.toFixed(1)}`,
      subtitle: `${statistics.attendedSessions}/${statistics.totalSessions} oturum`,
      icon: TrendingUp,
      variant: getAttendanceVariant(statistics.attendanceRate),
    },
    {
      title: 'Riskli Dersler',
      value: statistics.coursesAtRisk.toString(),
      subtitle: statistics.coursesAtRisk > 0 ? 'Dikkat gerekli!' : 'Sorun yok',
      icon: AlertTriangle,
      variant: statistics.coursesAtRisk > 0 ? ('danger' as const) : ('success' as const),
    },
    {
      title: 'Bugünkü Dersler',
      value: statistics.todayScheduleCount.toString(),
      subtitle: 'programda ders var',
      icon: CalendarCheck,
      variant: statistics.todayScheduleCount > 0 ? ('gold' as const) : ('default' as const),
    },
  ];

  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6"
      role="region"
      aria-label="Dashboard İstatistikleri"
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
