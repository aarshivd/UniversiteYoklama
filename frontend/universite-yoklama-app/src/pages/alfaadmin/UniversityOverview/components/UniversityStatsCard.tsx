'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// UNIVERSITY STATS CARD — Gradient container with colorful stat items
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import {
  Building,
  Building2,
  BookOpen,
  GraduationCap,
  Users,
  TrendingUp,
  BarChart3,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { useTranslation } from '@/hooks/useTranslation';
import { getRiskColor } from '@/utils/chartHelpers';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { UniversityAttendanceOverview } from '@/types/admin.types';

interface UniversityStatsCardProps {
  overview: UniversityAttendanceOverview | undefined;
  isLoading: boolean;
}

interface StatItem {
  title: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  subtitle: string;
}

const getAttendanceTextClass = (rate: number): string => {
  if (rate >= 70) return 'text-mtu-turquoise-300';
  if (rate >= 50) return 'text-mtu-orange-300';
  return 'text-red-300';
};

export default function UniversityStatsCard({
  overview,
  isLoading,
}: Readonly<UniversityStatsCardProps>) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();

  if (isLoading || !overview) {
    return <StatsCardSkeleton />;
  }

  const stats: StatItem[] = [
    {
      title: t('alfaAdmin.overview.stats.faculties'),
      value: overview.totalFaculties.toLocaleString('tr-TR'),
      icon: Building,
      iconBg: 'bg-mtu-turquoise-400/30',
      iconColor: 'text-mtu-turquoise-300',
      subtitle: t('alfaAdmin.overview.stats.totalFaculties'),
    },
    {
      title: t('alfaAdmin.overview.stats.departments'),
      value: overview.totalDepartments.toLocaleString('tr-TR'),
      icon: Building2,
      iconBg: 'bg-white/15',
      iconColor: 'text-white',
      subtitle: t('alfaAdmin.overview.stats.totalDepartments'),
    },
    {
      title: t('alfaAdmin.overview.stats.courses'),
      value: overview.totalCourses.toLocaleString('tr-TR'),
      icon: BookOpen,
      iconBg: 'bg-mtu-gold-400/30',
      iconColor: 'text-mtu-gold-300',
      subtitle: t('alfaAdmin.overview.stats.activeCourses'),
    },
    {
      title: t('alfaAdmin.overview.stats.students'),
      value: overview.totalStudents.toLocaleString('tr-TR'),
      icon: GraduationCap,
      iconBg: 'bg-mtu-turquoise-400/30',
      iconColor: 'text-mtu-turquoise-300',
      subtitle: t('alfaAdmin.overview.stats.enrolledStudents'),
    },
    {
      title: t('alfaAdmin.overview.stats.teachers'),
      value: overview.totalTeachers.toLocaleString('tr-TR'),
      icon: Users,
      iconBg: 'bg-mtu-orange-400/30',
      iconColor: 'text-mtu-orange-300',
      subtitle: t('alfaAdmin.overview.stats.activeTeachers'),
    },
    {
      title: t('alfaAdmin.overview.stats.sessions'),
      value: overview.totalSessions.toLocaleString('tr-TR'),
      icon: TrendingUp,
      iconBg: 'bg-mtu-gold-400/30',
      iconColor: 'text-mtu-gold-300',
      subtitle: t('alfaAdmin.overview.stats.totalSessions'),
    },
  ];

  return (
    <GlassCard variant="gradient" padding="lg" shadow="lg" className="relative overflow-hidden">
      <div className="absolute inset-0 opacity-10" aria-hidden="true">
        <div className="absolute top-0 left-1/3 w-48 h-48 bg-mtu-turquoise-400 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-36 h-36 bg-mtu-gold-400 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-mtu-turquoise-400" />
            <h2 className="text-lg font-semibold text-white">{t('alfaAdmin.overview.stats.generalStats')}</h2>
          </div>
          <div className="hidden sm:flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm text-white/70 font-medium">{t('alfaAdmin.overview.stats.overallAttendance')}</p>
              <p className={`text-base font-bold ${getAttendanceTextClass(overview.overallAttendanceRate)}`}>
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

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 lg:gap-6">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: index * 0.04 }}
              className="text-center group"
            >
              <div className={`w-11 h-11 mx-auto mb-2.5 rounded-xl flex items-center justify-center ${stat.iconBg} backdrop-blur-sm transition-transform group-hover:scale-110`}>
                <stat.icon className={`w-5 h-5 ${stat.iconColor}`} />
              </div>
              <p className="text-xs font-semibold tracking-wider text-white/70 mb-1">{stat.title}</p>
              <p className="text-2xl font-bold text-white">{stat.value}</p>
              <p className="text-sm text-white/55 mt-0.5">{stat.subtitle}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}

function StatsCardSkeleton() {
  return (
    <GlassCard variant="gradient" padding="lg" shadow="lg" className="relative overflow-hidden">
      <div className="absolute inset-0 opacity-10" aria-hidden="true">
        <div className="absolute top-0 left-1/3 w-48 h-48 bg-mtu-turquoise-400 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-36 h-36 bg-mtu-gold-400 rounded-full blur-3xl" />
      </div>
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-5 h-5 rounded bg-white/20 animate-pulse" />
          <div className="w-44 h-5 rounded bg-white/20 animate-pulse" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 lg:gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="text-center">
              <div className="w-11 h-11 mx-auto mb-2.5 rounded-xl bg-white/10 animate-pulse" />
              <div className="w-10 h-3 mx-auto rounded bg-white/10 animate-pulse mb-1" />
              <div className="w-8 h-5 mx-auto rounded bg-white/10 animate-pulse" />
              <div className="w-16 h-3 mx-auto mt-0.5 rounded bg-white/10 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}
