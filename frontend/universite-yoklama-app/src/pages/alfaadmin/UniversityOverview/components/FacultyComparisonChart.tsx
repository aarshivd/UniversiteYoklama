'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY COMPARISON CHART — Dual-theme with row numbering & attendance bars
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { useTranslation } from '@/hooks/useTranslation';
import { getAttendanceColor, ATTENDANCE_THRESHOLDS } from '@/utils/chartHelpers';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { FacultyAttendanceSummary } from '@/types/admin.types';

interface FacultyComparisonChartProps {
  faculties: FacultyAttendanceSummary[];
  isLoading: boolean;
}

// Row number color-coded by attendance rate (dual-theme)
const getRowNumberClass = (rate: number): string => {
  
  if (rate >= ATTENDANCE_THRESHOLDS.SAFE) return 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20';
  if (rate >= ATTENDANCE_THRESHOLDS.WARNING) return 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20 text-mtu-orange-600 dark:text-mtu-orange-400 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20';
  return 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-200/50 dark:border-red-500/20';
};

export default function FacultyComparisonChart({
  faculties,
  isLoading,
}: Readonly<FacultyComparisonChartProps>) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();

  if (isLoading) {
    return <ChartSkeleton />;
  }

  const sortedFaculties = [...faculties].sort(
    (a, b) => b.attendanceRate - a.attendanceRate
  );

  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden border-l-4 border-l-mtu-turquoise-500">
      {/* Header */}
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <BarChart3 className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">{t('alfaAdmin.overview.comparison.title')}</h3>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{t('alfaAdmin.overview.comparison.subtitle')}</p>
          </div>
        </div>
      </div>

      {/* Faculty Bars */}
      <div className="p-4">
        <div className="space-y-3">
          {sortedFaculties.map((faculty, index) => {
  
            const barColor = getAttendanceColor(faculty.attendanceRate);

            return (
              <motion.div
                key={faculty.facultyId}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.3,
                  delay: reducedMotion ? 0 : index * 0.05,
                }}
                className="p-3 rounded-xl bg-mtu-gray-50/50 dark:bg-white/5 border border-mtu-gray-200/50 dark:border-white/5"
              >
                {/* Row info */}
                <div className="flex items-center gap-3 mb-2">
                  {/* Row number */}
                  <span className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0 ${getRowNumberClass(faculty.attendanceRate)}`}>
                    {index + 1}
                  </span>
                  {/* Faculty name */}
                  <span className="text-sm text-mtu-navy-900 dark:text-white font-medium truncate flex-1 min-w-0">
                    {faculty.facultyCode
                      ? t(`alfaAdmin.faculties.${faculty.facultyCode}`, { defaultValue: faculty.facultyName || faculty.facultyCode })
                      : (faculty.facultyName || t('alfaAdmin.unnamedFaculty'))}
                  </span>
                  {/* Student count + Attendance badge */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 hidden sm:inline">
                      {t('alfaAdmin.overview.comparison.students', { count: faculty.studentCount })}
                    </span>
                    <Badge
                      variant={faculty.attendanceRate >= ATTENDANCE_THRESHOLDS.SAFE ? 'success' : faculty.attendanceRate >= ATTENDANCE_THRESHOLDS.WARNING ? 'warning' : 'error'}
                      size="sm"
                    >
                      %{faculty.attendanceRate.toFixed(1)}
                    </Badge>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="relative h-5 bg-mtu-gray-100 dark:bg-white/5 rounded-lg overflow-hidden">
                  <motion.div
                    className="absolute inset-y-0 left-0 rounded-lg"
                    style={{ background: `linear-gradient(90deg, ${barColor}CC, ${barColor})` }}
                    initial={{ width: 0 }}
                    animate={{ width: `${faculty.attendanceRate}%` }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.5,
                      delay: reducedMotion ? 0 : index * 0.05,
                    }}
                  />
                  {faculty.deanName && (
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">
                      {faculty.deanName}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </GlassCard>
  );
}

function ChartSkeleton() {
  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden border-l-4 border-l-mtu-turquoise-500">
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
          <div className="space-y-1">
            <div className="w-40 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            <div className="w-28 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="p-4 space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="p-3 rounded-xl bg-mtu-navy-50/30 dark:bg-white/5 space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
              <div className="w-32 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
              <div className="flex-1" />
              <div className="w-14 h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            </div>
            <div className="h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded-lg animate-pulse" />
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
