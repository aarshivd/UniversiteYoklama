'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// SYSTEM STATS GRID — Unified gradient container with 10 stat items
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import {
  Building,
  Building2,
  BookOpen,
  Users,
  GraduationCap,
  UserCog,
  Shield,
  TrendingUp,
  AlertTriangle,
  Calendar,
  BarChart3,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { getRiskColor } from '@/utils/chartHelpers';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { UniversityAttendanceOverview } from '@/types/admin.types';
import type { UnifiedStatItem } from '../types';

interface SystemStatsGridProps {
  overview: UniversityAttendanceOverview | undefined;
  studentsAtRiskCount: number;
  isLoading: boolean;
}

const getAttendanceTextClass = (rate: number): string => {
  if (rate >= 70) return 'text-mtu-turquoise-300';
  if (rate >= 50) return 'text-mtu-orange-300';
  return 'text-red-300';
};

export default function SystemStatsGrid({
  overview,
  studentsAtRiskCount,
  isLoading,
}: Readonly<SystemStatsGridProps>) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();

  if (isLoading || !overview) {
    return <StatsGridSkeleton />;
  }

  const stats: UnifiedStatItem[] = [
    {
      title: t('alfaAdmin.statFaculties'),
      value: overview.totalFaculties.toLocaleString('tr-TR'),
      icon: Building,
      iconBg: 'bg-mtu-turquoise-400/30',
      iconColor: 'text-mtu-turquoise-300',
      subtitle: t('alfaAdmin.statFacultiesDesc'),
    },
    {
      title: t('alfaAdmin.statDepartments'),
      value: overview.totalDepartments.toLocaleString('tr-TR'),
      icon: Building2,
      iconBg: 'bg-white/15',
      iconColor: 'text-white',
      subtitle: t('alfaAdmin.statDepartmentsDesc'),
    },
    {
      title: t('alfaAdmin.statCourses'),
      value: overview.totalCourses.toLocaleString('tr-TR'),
      icon: BookOpen,
      iconBg: 'bg-mtu-gold-400/30',
      iconColor: 'text-mtu-gold-300',
      subtitle: t('alfaAdmin.statCoursesDesc'),
    },
    {
      title: t('alfaAdmin.statStudents'),
      value: overview.totalStudents.toLocaleString('tr-TR'),
      icon: GraduationCap,
      iconBg: 'bg-mtu-turquoise-400/30',
      iconColor: 'text-mtu-turquoise-300',
      subtitle: t('alfaAdmin.statStudentsDesc'),
    },
    {
      title: t('alfaAdmin.statTeachers'),
      value: overview.totalTeachers.toLocaleString('tr-TR'),
      icon: Users,
      iconBg: 'bg-mtu-orange-400/30',
      iconColor: 'text-mtu-orange-300',
      subtitle: t('alfaAdmin.statTeachersDesc'),
    },
    {
      title: t('alfaAdmin.statAdvisors'),
      value: overview.totalAdmins.toLocaleString('tr-TR'),
      icon: UserCog,
      iconBg: 'bg-white/15',
      iconColor: 'text-white',
      subtitle: t('alfaAdmin.statAdvisorsDesc'),
    },
    {
      title: t('alfaAdmin.statDeans'),
      value: overview.totalSuperAdmins.toLocaleString('tr-TR'),
      icon: Shield,
      iconBg: 'bg-mtu-gold-400/30',
      iconColor: 'text-mtu-gold-300',
      subtitle: t('alfaAdmin.statDeansDesc'),
    },
    {
      title: t('alfaAdmin.statAttendance'),
      value: `%${overview.overallAttendanceRate.toFixed(1)}`,
      icon: TrendingUp,
      iconBg: 'bg-white/20',
      iconColor: getAttendanceTextClass(overview.overallAttendanceRate),
      subtitle: t('alfaAdmin.statAttendanceDesc'),
    },
    {
      title: t('alfaAdmin.statSessions'),
      value: overview.totalSessions.toLocaleString('tr-TR'),
      icon: Calendar,
      iconBg: 'bg-mtu-turquoise-400/30',
      iconColor: 'text-mtu-turquoise-300',
      subtitle: t('alfaAdmin.statSessionsDesc'),
    },
    {
      title: t('alfaAdmin.statRiskStudents'),
      value: studentsAtRiskCount.toLocaleString('tr-TR'),
      icon: AlertTriangle,
      iconBg: studentsAtRiskCount > 0 ? 'bg-red-400/30' : 'bg-white/15',
      iconColor: studentsAtRiskCount > 0 ? 'text-red-300' : 'text-white',
      subtitle: t('alfaAdmin.statRiskStudentsDesc'),
    },
  ];

  return (
    <GlassCard variant="gradient" padding="lg" shadow="lg" className="relative overflow-hidden">
      <div className="absolute inset-0 opacity-10" aria-hidden="true">
        <div className="absolute top-0 left-1/3 w-48 h-48 bg-mtu-turquoise-400 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-36 h-36 bg-mtu-gold-400 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-mtu-turquoise-400" />
            <h2 className="text-lg font-semibold text-white">{t('alfaAdmin.universityStatistics')}</h2>
          </div>
          <div className="hidden sm:flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm text-white/70 font-medium">{t('alfaAdmin.overallAttendanceLabel')}</p>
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

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 lg:gap-6">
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
          <div className="w-44 h-5 rounded bg-white/20 animate-pulse" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 lg:gap-6">
          {[...Array(10)].map((_, i) => (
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
