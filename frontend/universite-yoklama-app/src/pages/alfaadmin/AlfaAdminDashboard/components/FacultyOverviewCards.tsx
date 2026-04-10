'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY OVERVIEW CARDS — Dual-theme with row numbering & colorful stats
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { Building, Users, BookOpen, AlertTriangle, Shield } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { getAttendanceColor, ATTENDANCE_THRESHOLDS } from '@/utils/chartHelpers';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { FacultyAttendanceSummary } from '@/types/admin.types';

// Row number color-coded by attendance rate (dual-theme)
const getRowNumberClass = (rate: number): string => {
  
  if (rate >= ATTENDANCE_THRESHOLDS.SAFE) return 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20';
  if (rate >= ATTENDANCE_THRESHOLDS.WARNING) return 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20 text-mtu-orange-600 dark:text-mtu-orange-400 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20';
  return 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-200/50 dark:border-red-500/20';
};

// Text color based on attendance rate (dual-theme)
const getRiskTextClass = (rate: number): string => {
  
  if (rate >= ATTENDANCE_THRESHOLDS.SAFE) return 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400';
  if (rate >= ATTENDANCE_THRESHOLDS.WARNING) return 'text-mtu-orange-600 dark:text-mtu-orange-400';
  return 'text-red-600 dark:text-red-400';
};

interface FacultyOverviewCardsProps {
  faculties: FacultyAttendanceSummary[];
  isLoading: boolean;
}

export default function FacultyOverviewCards({
  faculties,
  isLoading,
}: Readonly<FacultyOverviewCardsProps>) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();

  if (isLoading) {
    return <FacultyOverviewSkeleton />;
  }

  if (faculties.length === 0) {
    return (
      <GlassCard variant="light" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Building className="w-12 h-12 text-mtu-gray-400 dark:text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-mtu-navy-900 dark:text-white mb-2">{t('alfaAdmin.noFacultiesFound')}</h3>
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">
            {t('alfaAdmin.noFacultiesFoundDesc')}
          </p>
        </div>
      </GlassCard>
    );
  }

  // Sort by attendance rate descending
  const sortedFaculties = [...faculties].sort((a, b) => b.attendanceRate - a.attendanceRate);

  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden border-l-4 border-l-mtu-navy-500">
      {/* Header */}
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
            <Building className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">{t('alfaAdmin.facultySummary')}</h3>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{t('alfaAdmin.facultyCountLabel', { count: faculties.length })}</p>
          </div>
        </div>
      </div>

      {/* Faculty Grid */}
      <div className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sortedFaculties.map((faculty, index) => (
            <motion.div
              key={faculty.facultyId}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
              className="p-4 rounded-xl bg-mtu-gray-50/50 dark:bg-white/5 hover:bg-mtu-navy-50/50 dark:hover:bg-white/10 transition-colors border border-mtu-gray-200/50 dark:border-white/5"
            >
              {/* Top row: number + name + progress ring */}
              <div className="flex items-start justify-between mb-3 gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  {/* Row number — color-coded by attendance */}
                  <span className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5 ${getRowNumberClass(faculty.attendanceRate)}`}>
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-base text-mtu-navy-900 dark:text-white font-semibold truncate">
                      {faculty.facultyCode 
                        ? t(`alfaAdmin.faculties.${faculty.facultyCode}`, { defaultValue: faculty.facultyName || faculty.facultyCode })
                        : (faculty.facultyName || t('alfaAdmin.unnamedFaculty'))}
                    </h4>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {faculty.facultyCode && (
                        <Badge variant="secondary" size="sm">
                          {faculty.facultyCode}
                        </Badge>
                      )}
                      {faculty.studentsAtRisk > 0 && (
                        <Badge variant="warning" size="sm">
                          <AlertTriangle className="w-3 h-3 mr-0.5" />
                          {t('alfaAdmin.absenceCount', { count: faculty.studentsAtRisk })}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="text-right">
                    <p className={`text-xl font-bold ${getRiskTextClass(faculty.attendanceRate)}`}>
                      %{faculty.attendanceRate.toFixed(1)}
                    </p>
                  </div>
                  <ProgressRing
                    value={faculty.attendanceRate}
                    size={48}
                    strokeWidth={5}
                    color={getAttendanceColor(faculty.attendanceRate)}
                    showValue={false}
                  />
                </div>
              </div>

              {/* Dean Info */}
              {faculty.deanName && (
                <div className="flex items-center gap-2 mb-3 px-2 py-1.5 rounded-lg bg-mtu-gold-50/50 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/30 dark:border-mtu-gold-500/15">
                  <div className="p-1 rounded-md bg-mtu-gold-100 dark:bg-mtu-gold-500/20">
                    <Shield className="w-3 h-3 text-mtu-gold-600 dark:text-mtu-gold-400" />
                  </div>
                  <span className="text-sm font-medium text-mtu-navy-800 dark:text-mtu-gray-300 truncate">{faculty.deanName}</span>
                </div>
              )}

              {/* Stats — colorful mini-cards */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-mtu-navy-50/50 dark:bg-white/5 border border-mtu-navy-100/50 dark:border-white/5">
                  <div className="flex items-center justify-center mb-1">
                    <Building className="w-3.5 h-3.5 text-mtu-navy-500 dark:text-mtu-navy-400" />
                  </div>
                  <p className="text-lg text-mtu-navy-900 dark:text-white font-bold">{faculty.departmentCount}</p>
                  <p className="text-xs text-mtu-gray-500 font-medium">{t('alfaAdmin.departmentLabel')}</p>
                </div>
                <div className="p-2 rounded-lg bg-mtu-turquoise-50/50 dark:bg-white/5 border border-mtu-turquoise-100/50 dark:border-white/5">
                  <div className="flex items-center justify-center mb-1">
                    <Users className="w-3.5 h-3.5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                  </div>
                  <p className="text-lg text-mtu-navy-900 dark:text-white font-bold">{faculty.studentCount}</p>
                  <p className="text-xs text-mtu-gray-500 font-medium">{t('courses.students')}</p>
                </div>
                <div className="p-2 rounded-lg bg-mtu-gold-50/50 dark:bg-white/5 border border-mtu-gold-100/50 dark:border-white/5">
                  <div className="flex items-center justify-center mb-1">
                    <BookOpen className="w-3.5 h-3.5 text-mtu-gold-500 dark:text-mtu-gold-400" />
                  </div>
                  <p className="text-lg text-mtu-navy-900 dark:text-white font-bold">{faculty.courseCount}</p>
                  <p className="text-xs text-mtu-gray-500 font-medium">{t('courses.title')}</p>
                </div>
              </div>

              {/* Risk indicator */}
              {faculty.studentsAtRisk > 0 && (
                <div className="mt-3 flex items-center gap-2 p-2 rounded-lg bg-red-50/80 dark:bg-red-500/10 border border-red-200/50 dark:border-red-500/20">
                  <AlertTriangle className="w-4 h-4 text-red-500 dark:text-red-400" />
                  <span className="text-sm text-red-600 dark:text-red-400">
                    {t('alfaAdmin.absenceStudentCount', { count: faculty.studentsAtRisk })}
                  </span>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}

function FacultyOverviewSkeleton() {
  return (
    <GlassCard variant="light" padding="none" className="border-l-4 border-l-mtu-navy-500">
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
          <div className="space-y-1">
            <div className="w-28 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            <div className="w-16 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="p-4 rounded-xl bg-mtu-navy-50/30 dark:bg-white/5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
                  <div className="space-y-1">
                    <div className="w-32 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                    <div className="w-16 h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                  </div>
                </div>
                <div className="w-12 h-12 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[...Array(3)].map((_, j) => (
                  <div key={j} className="h-16 rounded-lg bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}
