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

interface AdminStatsGridProps {
  statistics: AdminDepartmentStatistics | undefined;
}

export default function AdminStatsGrid({ statistics }: AdminStatsGridProps) {
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

  if (!statistics) {
    return <StatsGridSkeleton />;
  }

  const stats = [
    {
      title: 'Toplam Öğrenci',
      value: statistics.totalStudents.toLocaleString('tr-TR'),
      icon: Users,
      variant: 'turquoise' as const,
    },
    {
      title: 'Toplam Öğretmen',
      value: statistics.totalTeachers.toLocaleString('tr-TR'),
      icon: UserCheck,
      variant: 'default' as const,
    },
    {
      title: 'Toplam Ders',
      value: statistics.totalCourses.toLocaleString('tr-TR'),
      icon: BookOpen,
      variant: 'navy' as const,
    },
    {
      title: 'Toplam Derslik',
      value: statistics.totalClassrooms.toLocaleString('tr-TR'),
      icon: Building2,
      variant: 'default' as const,
    },
    {
      title: 'Aktif Oturum',
      value: statistics.activeSessions.toString(),
      subtitle: 'Şu an devam eden',
      icon: Calendar,
      variant: statistics.activeSessions > 0 ? ('gold' as const) : ('default' as const),
    },
    {
      title: 'Haftalık Katılım',
      value: `%${statistics.weeklyAttendanceRate.toFixed(1)}`,
      icon: TrendingUp,
      variant: statistics.weeklyAttendanceRate >= 70 ? ('default' as const) : ('orange' as const),
      trend: {
        value: statistics.weeklyAttendanceRate >= statistics.monthlyAttendanceRate ? 2 : -2,
        label: 'aylık ort.',
      },
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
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

function StatsGridSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {[...Array(6)].map((_, i) => (
        <div
          key={i}
          className="h-28 rounded-xl bg-mtu-gray-100 dark:bg-white/5 animate-pulse border border-mtu-gray-200 dark:border-white/10"
        />
      ))}
    </div>
  );
}
