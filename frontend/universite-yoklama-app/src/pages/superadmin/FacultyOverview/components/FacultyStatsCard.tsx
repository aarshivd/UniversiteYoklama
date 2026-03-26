'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY STATS CARD COMPONENT
// Glassmorphism faculty summary with gradient icon containers, dual-theme
// ═══════════════════════════════════════════════════════════════════════════════

import {
  Building,
  Building2,
  GraduationCap,
  Users,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { getRiskColor } from '@/utils/chartHelpers';
import type { FacultyAttendanceOverview } from '@/types/admin.types';

interface FacultyStatsCardProps {
  overview: FacultyAttendanceOverview | undefined;
  isLoading?: boolean;
}

export default function FacultyStatsCard({
  overview,
  isLoading,
}: FacultyStatsCardProps) {
  const { t } = useTranslation();
  if (isLoading || !overview) {
  
    return <FacultyStatsCardSkeleton />;
  }

  const totalStudentsAtRisk = overview.departmentSummaries.reduce(
    (sum, d) => sum + d.studentsAtRisk,
    0
  );

  return (
    <GlassCard variant="light" padding="lg">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        {/* Faculty Info */}
        <div className="flex items-start gap-4">
          <div className="p-4 rounded-2xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
            <Building className="w-10 h-10 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">
                {overview.facultyName}
              </h2>
              <Badge variant="success" size="md">
                Aktif
              </Badge>
            </div>
            <p className="text-mtu-gray-600 dark:text-mtu-gray-400 mt-1">
              {overview.totalDepartments} Bölüm • {overview.totalCourses} Ders
            </p>
            {totalStudentsAtRisk > 0 && (
              <Badge variant="danger" size="sm" className="mt-2">
                <AlertTriangle className="w-3 h-3 mr-1" />
                {totalStudentsAtRisk} öğrenci risk altında
              </Badge>
            )}
          </div>
        </div>

        {/* Attendance Rate */}
        <div className="flex items-center gap-4">
          <ProgressRing
            value={overview.overallAttendanceRate}
            size={80}
            strokeWidth={8}
            color={getRiskColor(overview.overallAttendanceRate)}
          />
          <div>
            <p className="text-3xl font-bold text-mtu-navy-900 dark:text-white">
              %{overview.overallAttendanceRate.toFixed(1)}
            </p>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">Genel Katılım Oranı</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-mtu-gray-100 dark:border-white/10">
        {/* Bölüm — navy */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
              <Building2 className="w-4 h-4 text-mtu-navy-600 dark:text-mtu-navy-400" />
            </div>
            <span className="text-2xl font-bold text-mtu-navy-900 dark:text-white">
              {overview.totalDepartments}
            </span>
          </div>
          <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">Bölüm</p>
        </div>

        {/* Öğrenci — turquoise */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
              <GraduationCap className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <span className="text-2xl font-bold text-mtu-navy-900 dark:text-white">
              {overview.totalStudents.toLocaleString('tr-TR')}
            </span>
          </div>
          <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{t('courses.students')}</p>
        </div>

        {/* Öğretmen — emerald */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-1.5 rounded-lg bg-linear-to-br from-emerald-100 to-emerald-50 dark:from-emerald-500/20 dark:to-emerald-400/10 border border-emerald-200/50 dark:border-emerald-500/20">
              <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <span className="text-2xl font-bold text-mtu-navy-900 dark:text-white">
              {overview.totalTeachers}
            </span>
          </div>
          <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{t('courses.teacher')}</p>
        </div>

        {/* Oturum — gold */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
              <Calendar className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
            </div>
            <span className="text-2xl font-bold text-mtu-navy-900 dark:text-white">
              {overview.totalSessions.toLocaleString('tr-TR')}
            </span>
          </div>
          <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">Oturum</p>
        </div>
      </div>
    </GlassCard>
  );
}

function FacultyStatsCardSkeleton() {
  return (
    <GlassCard variant="light" padding="lg">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-18 h-18 rounded-2xl bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
          <div className="space-y-2">
            <div className="w-48 h-7 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            <div className="w-32 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          </div>
        </div>
        <div className="w-20 h-20 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-mtu-gray-100 dark:border-white/10">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="text-center">
            <div className="w-16 h-8 mx-auto bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            <div className="w-12 h-3 mx-auto mt-2 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
