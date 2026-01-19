'use client';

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
  type LucideIcon,
} from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import { Skeleton } from '@/components/atoms/Skeleton';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeStaggerVariants, safeStaggerItemVariants } from '@/utils/motion';
import type { UniversityAttendanceOverview } from '@/types/admin.types';

interface SystemStatsGridProps {
  overview: UniversityAttendanceOverview | undefined;
  studentsAtRiskCount: number;
  isLoading: boolean;
}

export default function SystemStatsGrid({
  overview,
  studentsAtRiskCount,
  isLoading,
}: Readonly<SystemStatsGridProps>) {
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();
  const containerVariants = safeStaggerVariants(reducedMotion);
  const itemVariants = safeStaggerItemVariants(reducedMotion);

  // Loading state - 10 skeleton cards for stats
  const skeletonIds = ['fac', 'dep', 'crs', 'stu', 'tea', 'adv', 'dean', 'att', 'ses', 'risk'] as const;

  if (isLoading) {
    return (
      <output className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4" aria-live="polite">
        {skeletonIds.map((id) => (
          <Skeleton key={`skeleton-${id}`} className="h-28 rounded-xl" />
        ))}
        <span className="sr-only">İstatistikler yükleniyor...</span>
      </output>
    );
  }

  const stats: Array<{
    title: string;
    value: string | number;
    icon: LucideIcon;
    variant: 'default' | 'navy' | 'turquoise' | 'gold' | 'orange' | 'gradient';
    subtitle: string;
  }> = [
    {
      title: 'Fakülteler',
      value: overview?.totalFaculties || 0,
      icon: Building,
      variant: 'turquoise',
      subtitle: 'Toplam fakülte',
    },
    {
      title: 'Bölümler',
      value: overview?.totalDepartments || 0,
      icon: Building2,
      variant: 'default',
      subtitle: 'Toplam bölüm',
    },
    {
      title: 'Dersler',
      value: overview?.totalCourses || 0,
      icon: BookOpen,
      variant: 'default',
      subtitle: 'Aktif ders',
    },
    {
      title: 'Öğrenciler',
      value: overview?.totalStudents || 0,
      icon: GraduationCap,
      variant: 'turquoise',
      subtitle: 'Kayıtlı öğrenci',
    },
    {
      title: 'Öğretmenler',
      value: overview?.totalTeachers || 0,
      icon: Users,
      variant: 'navy',
      subtitle: 'Aktif öğretmen',
    },
    {
      title: 'Danışmanlar',
      value: overview?.totalAdmins || 0,
      icon: UserCog,
      variant: 'default',
      subtitle: 'Bölüm danışmanı',
    },
    {
      title: 'Dekanlar',
      value: overview?.totalSuperAdmins || 0,
      icon: Shield,
      variant: 'gold',
      subtitle: 'Fakülte dekanı',
    },
    {
      title: 'Katılım',
      value: `%${(overview?.overallAttendanceRate || 0).toFixed(1)}`,
      icon: TrendingUp,
      variant: 'turquoise',
      subtitle: 'Genel oran',
    },
    {
      title: 'Oturumlar',
      value: overview?.totalSessions || 0,
      icon: Calendar,
      variant: 'default',
      subtitle: 'Toplam oturum',
    },
    {
      title: 'Riskli Öğrenci',
      value: studentsAtRiskCount,
      icon: AlertTriangle,
      variant: 'orange',
      subtitle: 'Dikkat gerektiren',
    },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4"
    >
      {stats.map((stat) => (
        <motion.div key={stat.title} variants={itemVariants}>
          <StatCard
            title={stat.title}
            value={stat.value}
            icon={stat.icon}
            variant={stat.variant}
            subtitle={stat.subtitle}
          />
        </motion.div>
      ))}
    </motion.div>
  );
}
