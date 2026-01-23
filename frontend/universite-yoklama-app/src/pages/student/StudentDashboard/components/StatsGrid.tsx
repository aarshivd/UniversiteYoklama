'use client';

import { motion } from 'framer-motion';
import { BookOpen, TrendingUp, AlertTriangle, CalendarCheck } from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { StudentStatistics } from '../types';

interface StatsGridProps {
  readonly statistics: StudentStatistics;
  readonly riskCoursesCount?: number;
}

export default function StatsGrid({ statistics, riskCoursesCount = 0 }: Readonly<StatsGridProps>) {
  const reducedMotion = usePrefersReducedMotion();

  // Guard against undefined statistics or missing properties
  if (statistics?.totalCourses === undefined) {
    return null;
  }

  const stats = [
    {
      title: 'Toplam Ders',
      value: statistics.totalCourses.toString(),
      subtitle: `${statistics.upcomingClasses} ders bugün`,
      icon: BookOpen,
      variant: 'turquoise' as const,
      ariaLabel: `Toplam ${statistics.totalCourses} ders, bugün ${statistics.upcomingClasses} ders var`,
    },
    {
      title: 'Katılım Oranı',
      value: `%${statistics.attendanceRate.toFixed(1)}`,
      subtitle: `${statistics.totalAttendance} yoklama kaydı`,
      icon: TrendingUp,
      variant: statistics.attendanceRate >= 70 ? 'default' as const : 'orange' as const,
      trend: statistics.attendanceRate >= 70
        ? { value: 5, label: 'geçen aya göre' }
        : { value: -3, label: 'geçen aya göre' },
      ariaLabel: `Katılım oranı yüzde ${statistics.attendanceRate.toFixed(1)}, ${
        statistics.attendanceRate >= 70 ? 'iyi durumda' : 'dikkat gerekli'
      }`,
    },
    {
      title: 'Riskli Dersler',
      value: riskCoursesCount.toString(),
      subtitle: riskCoursesCount > 0 ? 'Dikkat gerekli!' : 'Sorun yok',
      icon: AlertTriangle,
      variant: riskCoursesCount > 0 ? 'orange' as const : 'default' as const,
      ariaLabel: `${riskCoursesCount} riskli ders${riskCoursesCount > 0 ? ', dikkat gerekli' : ''}`,
    },
    {
      title: 'Bugünkü Dersler',
      value: statistics.upcomingClasses.toString(),
      subtitle: 'programda ders var',
      icon: CalendarCheck,
      variant: 'navy' as const,
      ariaLabel: `Bugün programda ${statistics.upcomingClasses} ders var`,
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
          aria-label={stat.ariaLabel}
        >
          <StatCard
            title={stat.title}
            value={stat.value}
            subtitle={stat.subtitle}
            icon={stat.icon}
            variant={stat.variant}
            trend={stat.trend}
          />
        </motion.div>
      ))}
    </div>
  );
}
