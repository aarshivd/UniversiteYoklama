'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// SUPERADMIN STATS GRID COMPONENT
// Unified gradient container with embedded stat items
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import {
  Building2,
  BookOpen,
  GraduationCap,
  Users,
  Calendar,
  TrendingUp,
  BarChart3,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { getRiskColor } from '@/utils/chartHelpers';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { FacultyAttendanceOverview, UnifiedStatItem } from '../types';

interface StatsGridProps {
  overview: FacultyAttendanceOverview | undefined;
}

// Helper: attendance rate text color for gradient background
const getAttendanceTextClass = (rate: number): string => {
  
  if (rate >= 70) return 'text-emerald-300';
  if (rate >= 50) return 'text-amber-300';
  return 'text-red-300';
};

export default function StatsGrid({ overview }: StatsGridProps) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();

  if (!overview) {
    return <StatsGridSkeleton />;
  }

  const stats: UnifiedStatItem[] = [
    {
      title: 'Toplam Bölüm',
      value: overview.totalDepartments.toLocaleString('tr-TR'),
      icon: Building2,
      iconBg: 'bg-white/15',
      iconColor: 'text-white',
      cardBg: 'bg-mtu-navy-500/25 border border-white/10',
    },
    {
      title: t('dashboard.totalCourses'),
      value: overview.totalCourses.toLocaleString('tr-TR'),
      icon: BookOpen,
      iconBg: 'bg-mtu-turquoise-400/30',
      iconColor: 'text-mtu-turquoise-300',
      cardBg: 'bg-mtu-turquoise-500/20 border border-mtu-turquoise-400/15',
    },
    {
      title: t('dashboard.totalStudents'),
      value: overview.totalStudents.toLocaleString('tr-TR'),
      icon: GraduationCap,
      iconBg: 'bg-mtu-gold-400/30',
      iconColor: 'text-mtu-gold-300',
      cardBg: 'bg-mtu-gold-500/20 border border-mtu-gold-400/15',
    },
    {
      title: t('dashboard.totalTeachers'),
      value: overview.totalTeachers.toLocaleString('tr-TR'),
      icon: Users,
      iconBg: 'bg-mtu-orange-400/30',
      iconColor: 'text-mtu-orange-300',
      cardBg: 'bg-mtu-orange-500/20 border border-mtu-orange-400/15',
    },
    {
      title: 'Toplam Oturum',
      value: overview.totalSessions.toLocaleString('tr-TR'),
      icon: Calendar,
      iconBg: 'bg-emerald-400/30',
      iconColor: 'text-emerald-300',
      cardBg: 'bg-emerald-500/20 border border-emerald-400/15',
    },
    {
      title: 'Katılım Oranı',
      value: `%${overview.overallAttendanceRate.toFixed(1)}`,
      icon: TrendingUp,
      iconBg: 'bg-white/20',
      iconColor: getAttendanceTextClass(overview.overallAttendanceRate),
      cardBg: 'bg-white/10 border border-white/15',
    },
  ];

  return (
    <GlassCard variant="gradient" padding="lg" shadow="lg" className="relative overflow-hidden">
      {/* Decorative background */}
      <div className="absolute inset-0 opacity-10" aria-hidden="true">
        <div className="absolute top-0 left-1/3 w-48 h-48 bg-mtu-turquoise-400 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-36 h-36 bg-mtu-gold-400 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        {/* Section title */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-mtu-turquoise-400" />
            <h2 className="text-lg font-semibold text-white">Fakülte İstatistikleri</h2>
          </div>
          {/* Overall attendance ring */}
          <div className="hidden sm:flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs text-white/60">Genel Katılım</p>
              <p className={`text-sm font-bold ${getAttendanceTextClass(overview.overallAttendanceRate)}`}>
                %{overview.overallAttendanceRate.toFixed(1)}
              </p>
            </div>
            <ProgressRing
              value={overview.overallAttendanceRate}
              size={44}
              strokeWidth={4}
              color={getRiskColor(overview.overallAttendanceRate)}
              showValue={false}
            />
          </div>
        </div>

        {/* Stats grid - internal items */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 lg:gap-6">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: index * 0.06 }}
              className={`text-center group rounded-xl p-4 backdrop-blur-sm transition-transform hover:scale-105 ${stat.cardBg || ''}`}
            >
              {/* Colorful icon container */}
              <div className={`w-12 h-12 mx-auto mb-3 rounded-xl flex items-center justify-center ${stat.iconBg} backdrop-blur-sm transition-transform group-hover:scale-110`}>
                <stat.icon className={`w-6 h-6 ${stat.iconColor}`} />
              </div>
              {/* Value */}
              <p className="text-2xl font-bold text-white">{stat.value}</p>
              {/* Title */}
              <p className="text-sm text-white/60 mt-1">{stat.title}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}

function StatsGridSkeleton() {
  return (
    <GlassCard variant="gradient" padding="lg" shadow="lg" className="relative overflow-hidden">
      <div className="absolute inset-0 opacity-10" aria-hidden="true">
        <div className="absolute top-0 left-1/3 w-48 h-48 bg-mtu-turquoise-400 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-36 h-36 bg-mtu-gold-400 rounded-full blur-3xl" />
      </div>
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-5 h-5 rounded bg-white/20 animate-pulse" />
          <div className="w-40 h-5 rounded bg-white/20 animate-pulse" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 lg:gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="text-center">
              <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-white/10 animate-pulse" />
              <div className="w-12 h-6 mx-auto rounded bg-white/10 animate-pulse" />
              <div className="w-20 h-4 mx-auto mt-1 rounded bg-white/10 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}
