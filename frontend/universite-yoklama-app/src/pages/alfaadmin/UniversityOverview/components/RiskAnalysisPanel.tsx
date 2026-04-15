'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// RISK ANALYSIS PANEL — Dual-theme with row numbering, MTU colors & ProgressRing
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { AlertTriangle, Building, Users, TrendingDown, TrendingUp } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { useTranslation } from '@/hooks/useTranslation';
import { getAttendanceColor, ATTENDANCE_THRESHOLDS } from '@/utils/chartHelpers';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { FacultyAttendanceSummary } from '@/types/admin.types';
import type { StudentAtRiskDetail } from '@/types/report.types';

interface RiskAnalysisPanelProps {
  faculties: FacultyAttendanceSummary[];
  studentsAtRisk: StudentAtRiskDetail[];
  isLoading: boolean;
}

// Row number color-coded by attendance rate (dual-theme)
const getRowNumberClass = (rate: number): string => {
  if (rate >= ATTENDANCE_THRESHOLDS.SAFE) return 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20';
  if (rate >= ATTENDANCE_THRESHOLDS.WARNING) return 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20 text-mtu-orange-600 dark:text-mtu-orange-400 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20';
  return 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-200/50 dark:border-red-500/20';
};

export default function RiskAnalysisPanel({
  faculties,
  studentsAtRisk,
  isLoading,
}: Readonly<RiskAnalysisPanelProps>) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();

  if (isLoading) {
    return <RiskPanelSkeleton />;
  }

  // Faculties with low attendance
  const lowAttendanceFaculties = faculties.filter((f) => f.attendanceRate < ATTENDANCE_THRESHOLDS.SAFE);

  // Use studentsAtRisk data if available, otherwise calculate from faculties
  const totalRiskStudents = studentsAtRisk.length > 0
    ? studentsAtRisk.length
    : faculties.reduce((sum, f) => sum + f.studentsAtRisk, 0);

  // Risk levels
  const criticalFaculties = faculties.filter((f) => f.attendanceRate < ATTENDANCE_THRESHOLDS.WARNING);
  const warningFaculties = faculties.filter(
    (f) => f.attendanceRate >= ATTENDANCE_THRESHOLDS.WARNING && f.attendanceRate < ATTENDANCE_THRESHOLDS.SAFE
  );

  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden border-l-4 border-l-mtu-orange-500">
      {/* Header */}
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-orange-100 to-mtu-orange-50 dark:from-mtu-orange-500/20 dark:to-mtu-orange-400/10 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20">
            <AlertTriangle className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">{t('alfaAdmin.overview.risk.title')}</h3>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{t('alfaAdmin.overview.risk.subtitle')}</p>
          </div>
        </div>
      </div>

      <div className="p-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {/* Critical Faculties */}
          <div className="p-3 rounded-xl bg-red-50/80 dark:bg-red-500/10 border border-red-200/50 dark:border-red-500/20 text-center">
            <TrendingDown className="w-5 h-5 text-red-500 dark:text-red-400 mx-auto mb-1.5" />
            <p className="text-2xl font-bold text-mtu-navy-900 dark:text-white">{criticalFaculties.length}</p>
            <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">{t('alfaAdmin.overview.risk.criticalFaculty')}</p>
          </div>
          {/* Warning */}
          <div className="p-3 rounded-xl bg-mtu-orange-50/80 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20 text-center">
            <AlertTriangle className="w-5 h-5 text-mtu-orange-500 dark:text-mtu-orange-400 mx-auto mb-1.5" />
            <p className="text-2xl font-bold text-mtu-navy-900 dark:text-white">{warningFaculties.length}</p>
            <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">{t('alfaAdmin.overview.risk.warning')}</p>
          </div>
          {/* Risk Students */}
          <div className="p-3 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20 text-center">
            <Users className="w-5 h-5 text-mtu-gold-500 dark:text-mtu-gold-400 mx-auto mb-1.5" />
            <p className="text-2xl font-bold text-mtu-navy-900 dark:text-white">{totalRiskStudents}</p>
            <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">{t('alfaAdmin.overview.risk.absentStudent')}</p>
          </div>
        </div>

        {/* Low Attendance Faculties */}
        {lowAttendanceFaculties.length > 0 ? (
          <div className="space-y-2.5">
            <h4 className="text-sm font-semibold text-mtu-navy-800 dark:text-mtu-gray-300 mb-3">
              {t('alfaAdmin.overview.risk.lowAttendanceFaculties')}
            </h4>
            {lowAttendanceFaculties.map((faculty, index) => (
              <motion.div
                key={faculty.facultyId}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.2,
                  delay: reducedMotion ? 0 : index * 0.05,
                }}
                className="flex items-center justify-between p-3 rounded-xl bg-mtu-gray-50/50 dark:bg-white/5 hover:bg-mtu-navy-50/50 dark:hover:bg-white/10 transition-colors border border-mtu-gray-200/50 dark:border-white/5"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {/* Row number */}
                  <span className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0 ${getRowNumberClass(faculty.attendanceRate)}`}>
                    {index + 1}
                  </span>
                  <div className="p-1.5 rounded-lg bg-mtu-orange-50 dark:bg-mtu-orange-500/15 border border-mtu-orange-200/30 dark:border-mtu-orange-500/15 flex-shrink-0">
                    <Building className="w-4 h-4 text-mtu-orange-500 dark:text-mtu-orange-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-mtu-navy-900 dark:text-white font-medium truncate">
                      {faculty.facultyCode
                        ? t(`alfaAdmin.faculties.${faculty.facultyCode}`, { defaultValue: faculty.facultyName || faculty.facultyCode })
                        : (faculty.facultyName || t('alfaAdmin.overview.risk.unnamedFaculty'))}
                    </p>
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                      {t('alfaAdmin.overview.risk.absentStudentsCount', { count: faculty.studentsAtRisk })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                  <Badge
                    variant={faculty.attendanceRate < ATTENDANCE_THRESHOLDS.WARNING ? 'error' : 'warning'}
                    size="sm"
                  >
                    %{faculty.attendanceRate.toFixed(1)}
                  </Badge>
                  <ProgressRing
                    value={faculty.attendanceRate}
                    size={36}
                    strokeWidth={3}
                    color={getAttendanceColor(faculty.attendanceRate)}
                    showValue={false}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="p-4 rounded-full bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/20 w-16 h-16 mx-auto mb-4 flex items-center justify-center border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
              <TrendingUp className="w-8 h-8 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
            </div>
            <p className="text-mtu-navy-900 dark:text-white font-medium">{t('alfaAdmin.overview.risk.allGood')}</p>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400 mt-1">
              {t('alfaAdmin.overview.risk.noCritical')}
            </p>
          </div>
        )}
      </div>
    </GlassCard>
  );
}

function RiskPanelSkeleton() {
  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden border-l-4 border-l-mtu-orange-500">
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
          <div className="space-y-1">
            <div className="w-28 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            <div className="w-36 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="p-4">
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="p-3 rounded-xl bg-mtu-navy-50/30 dark:bg-white/5 text-center space-y-2">
              <div className="w-5 h-5 mx-auto rounded bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
              <div className="w-8 h-6 mx-auto rounded bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
              <div className="w-16 h-3 mx-auto rounded bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
            </div>
          ))}
        </div>
        <div className="space-y-2.5">
          <div className="w-40 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse mb-3" />
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-mtu-navy-50/30 dark:bg-white/5 animate-pulse" />
          ))}
        </div>
      </div>
    </GlassCard>
  );
}
