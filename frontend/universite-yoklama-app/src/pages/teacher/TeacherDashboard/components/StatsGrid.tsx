'use client';

import { motion } from 'framer-motion';
import { BookOpen, Users, TrendingUp, FileText, Calendar, Activity } from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import type { TeacherStatistics } from '../types';

interface StatsGridProps {
  statistics: TeacherStatistics | null;
  isLoading?: boolean;
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function StatsGrid({ statistics, isLoading }: StatsGridProps) {
  if (isLoading || !statistics) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="h-28 bg-white/10 rounded-2xl" />
          </div>
        ))}
      </div>
    );
  }

  const getAttendanceVariant = (rate: number) => {
    if (rate >= 80) return 'default' as const;
    if (rate >= 60) return 'orange' as const;
    return 'orange' as const;
  };

  const stats = [
    {
      title: 'Toplam Ders',
      value: statistics.totalCourses.toString(),
      subtitle: `${statistics.todaySessionsCount} bugün`,
      icon: BookOpen,
      variant: 'turquoise' as const,
    },
    {
      title: 'Toplam Öğrenci',
      value: statistics.totalStudents.toString(),
      subtitle: 'Tüm derslerde',
      icon: Users,
      variant: 'default' as const,
    },
    {
      title: 'Haftalık Katılım',
      value: `%${statistics.weeklyAttendanceRate.toFixed(1)}`,
      subtitle: 'Bu hafta',
      icon: TrendingUp,
      variant: getAttendanceVariant(statistics.weeklyAttendanceRate),
      trend: statistics.weeklyAttendanceRate >= statistics.monthlyAttendanceRate
        ? { value: Math.abs(statistics.weeklyAttendanceRate - statistics.monthlyAttendanceRate).toFixed(1), label: 'geçen aya göre' }
        : { value: -Math.abs(statistics.weeklyAttendanceRate - statistics.monthlyAttendanceRate).toFixed(1), label: 'geçen aya göre' },
    },
    {
      title: 'Aktif Oturum',
      value: statistics.activeSessions.toString(),
      subtitle: statistics.activeSessions > 0 ? 'Şu anda aktif' : 'Aktif oturum yok',
      icon: Activity,
      variant: statistics.activeSessions > 0 ? 'turquoise' as const : 'default' as const,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.title}
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          transition={{ delay: index * 0.1 }}
        >
          <StatCard {...stat} />
        </motion.div>
      ))}
    </div>
  );
}
