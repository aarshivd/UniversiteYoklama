'use client';


import { motion } from 'framer-motion';
import { Building2, Users, BookOpen, TrendingUp } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { GlassCard } from '@/components/molecules/GlassCard';
import { CHART_COLORS } from '../types';
import type { DepartmentAttendanceSummary } from '@/types/admin.types';

interface DepartmentComparisonProps {
  departments: DepartmentAttendanceSummary[];
  isLoading?: boolean;
}

export default function DepartmentComparison({
  departments,
  isLoading,
}: DepartmentComparisonProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <GlassCard variant="light" padding="md">
        <div className="animate-pulse">
          <div className="h-6 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-48 mb-4" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-mtu-navy-50/30 dark:bg-white/5 rounded" />
            ))}
          </div>
        </div>
      </GlassCard>
    );
  }

  // Sort departments by attendance rate
  const sortedDepartments = [...departments].sort(
    (a, b) => b.attendanceRate - a.attendanceRate
  );

  const maxRate = departments.length > 0
    ? Math.max(...departments.map((d) => d.attendanceRate), 100)
    : 100;

  const getBarColor = (rate: number) => {
  
    if (rate >= 80) return CHART_COLORS.success;
    if (rate >= 60) return CHART_COLORS.warning;
    return CHART_COLORS.danger;
  };

  return (
    <GlassCard variant="light" padding="md">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/30 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20 shadow-sm">
          <Building2 className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <div>
          <h3 className="text-mtu-navy-900 dark:text-white font-semibold">{t('admin.departmentComparison')}</h3>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.byAttendanceRates')}</p>
        </div>
      </div>

      {sortedDepartments.length > 0 ? (
        <div className="space-y-4">
          {sortedDepartments.map((dept, index) => (
            <motion.div
              key={dept.departmentId}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="relative"
            >
              {/* Department Info */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">#{index + 1}</span>
                  <span className="text-mtu-navy-900 dark:text-white font-medium">{dept.departmentName}</span>
                  {dept.departmentCode && (
                    <span className="text-xs text-mtu-gray-500">({dept.departmentCode})</span>
                  )}
                </div>
                <span
                  className="text-sm font-bold"
                  style={{ color: getBarColor(dept.attendanceRate) }}
                >
                  %{dept.attendanceRate.toFixed(1)}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: getBarColor(dept.attendanceRate) }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(dept.attendanceRate / maxRate) * 100}%` }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                />
              </div>

              {/* Stats Row */}
              <div className="flex items-center gap-4 mt-2 text-xs text-mtu-gray-500">
                <div className="flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  <span>{t('admin.studentCount', { count: dept.studentCount })}</span>
                </div>
                <div className="flex items-center gap-1">
                  <BookOpen className="w-3 h-3" />
                  <span>{t('admin.courseCount', { count: dept.courseCount })}</span>
                </div>
                {dept.studentsAtRisk > 0 && (
                  <div className="flex items-center gap-1 text-mtu-orange-500 dark:text-mtu-orange-400">
                    <TrendingUp className="w-3 h-3" />
                    <span>{t('admin.riskCount', { count: dept.studentsAtRisk })}</span>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Building2 className="w-10 h-10 text-mtu-gray-500 mb-3" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.noDepartmentData')}</p>
        </div>
      )}

      {/* Legend */}
      {sortedDepartments.length > 0 && (
        <div className="flex items-center justify-center gap-6 mt-6 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: CHART_COLORS.success }}
            />
            <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.rateLegend80')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: CHART_COLORS.warning }}
            />
            <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.rateLegend60_79')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: CHART_COLORS.danger }}
            />
            <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.rateLegendBelow60')}</span>
          </div>
        </div>
      )}
    </GlassCard>
  );
}
