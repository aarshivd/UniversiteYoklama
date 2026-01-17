'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// SUPERADMIN STATS GRID COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import {
  Building2,
  BookOpen,
  GraduationCap,
  Users,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import type { FacultyAttendanceOverview } from '../types';

interface StatsGridProps {
  overview: FacultyAttendanceOverview | undefined;
}

export default function StatsGrid({ overview }: StatsGridProps) {
  if (!overview) {
    return <StatsGridSkeleton />;
  }

  const stats = [
    {
      title: 'Toplam Bölüm',
      value: overview.totalDepartments.toLocaleString('tr-TR'),
      icon: Building2,
      variant: 'navy' as const,
    },
    {
      title: 'Toplam Ders',
      value: overview.totalCourses.toLocaleString('tr-TR'),
      icon: BookOpen,
      variant: 'turquoise' as const,
    },
    {
      title: 'Toplam Öğrenci',
      value: overview.totalStudents.toLocaleString('tr-TR'),
      icon: GraduationCap,
      variant: 'default' as const,
    },
    {
      title: 'Toplam Öğretmen',
      value: overview.totalTeachers.toLocaleString('tr-TR'),
      icon: Users,
      variant: 'default' as const,
    },
    {
      title: 'Toplam Oturum',
      value: overview.totalSessions.toLocaleString('tr-TR'),
      icon: Calendar,
      variant: 'gold' as const,
    },
    {
      title: 'Katılım Oranı',
      value: `%${overview.overallAttendanceRate.toFixed(1)}`,
      icon: TrendingUp,
      variant: overview.overallAttendanceRate >= 70 ? ('default' as const) : ('orange' as const),
      trend: {
        value: overview.overallAttendanceRate >= 70 ? 2 : -2,
        label: overview.overallAttendanceRate >= 70 ? 'hedef üstü' : 'hedef altı',
      },
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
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
          className="h-28 rounded-xl bg-white/5 animate-pulse border border-white/10"
        />
      ))}
    </div>
  );
}
