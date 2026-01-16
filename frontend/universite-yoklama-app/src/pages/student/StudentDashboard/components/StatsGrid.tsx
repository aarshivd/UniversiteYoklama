'use client';

import { motion } from 'framer-motion';
import { BookOpen, TrendingUp, AlertTriangle, CalendarCheck } from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import type { StudentStatistics } from '../types';

interface StatsGridProps {
  statistics: StudentStatistics;
  riskCoursesCount?: number;
}

export default function StatsGrid({ statistics, riskCoursesCount = 0 }: StatsGridProps) {
  const stats = [
    {
      title: 'Toplam Ders',
      value: statistics.totalCourses.toString(),
      subtitle: `${statistics.upcomingClasses} ders bugün`,
      icon: BookOpen,
      variant: 'turquoise' as const,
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
    },
    {
      title: 'Riskli Dersler',
      value: riskCoursesCount.toString(),
      subtitle: riskCoursesCount > 0 ? 'Dikkat gerekli!' : 'Sorun yok',
      icon: AlertTriangle,
      variant: riskCoursesCount > 0 ? 'orange' as const : 'default' as const,
    },
    {
      title: 'Bugünkü Dersler',
      value: statistics.upcomingClasses.toString(),
      subtitle: 'programda ders var',
      icon: CalendarCheck,
      variant: 'navy' as const,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <StatCard {...stat} />
        </motion.div>
      ))}
    </div>
  );
}
