'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT OVERVIEW COMPONENT
// Glassmorphism department list with color-coded rows
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { Building2, Users, BookOpen, AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { getRiskColor } from '@/utils/chartHelpers';
import type { DepartmentAttendanceSummary } from '../types';

// Row number color-coded by attendance rate (dual-theme)
const getRowNumberClass = (rate: number): string => {
  
  if (rate >= 70) return 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-500/20';
  if (rate >= 50) return 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-200/50 dark:border-amber-500/20';
  return 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-200/50 dark:border-red-500/20';
};

// Text color based on attendance rate (dual-theme)
const getRiskTextClass = (rate: number): string => {
  
  if (rate >= 70) return 'text-emerald-600 dark:text-emerald-400';
  if (rate >= 50) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

interface DepartmentOverviewProps {
  departments: DepartmentAttendanceSummary[] | undefined;
  isLoading?: boolean;
}

export default function DepartmentOverview({
  departments,
  isLoading,
}: DepartmentOverviewProps) {
  if (isLoading || !departments) {
    return <DepartmentOverviewSkeleton />;
  }

  if (departments.length === 0) {
    return (
      <GlassCard variant="light" padding="lg">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Building2 className="w-12 h-12 text-mtu-gray-400 dark:text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-mtu-navy-900 dark:text-white mb-2">Bölüm Bulunamadı</h3>
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">Henüz kayıtlı bölüm bulunmuyor.</p>
        </div>
      </GlassCard>
    );
  }

  const sortedDepartments = [...departments].sort(
    (a, b) => b.attendanceRate - a.attendanceRate
  );

  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden border-l-4 border-l-mtu-navy-500">
      {/* Header */}
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20 backdrop-blur-sm">
            <Building2 className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Bölüm Özeti</h3>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{departments.length} bölüm</p>
          </div>
        </div>
      </div>

      {/* Department List */}
      <div className="divide-y divide-mtu-gray-100 dark:divide-white/5 max-h-[420px] overflow-y-auto">
        {sortedDepartments.map((dept, index) => (
          <motion.div
            key={dept.departmentId}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.03 }}
            className={`p-4 transition-colors ${
              index % 2 === 0
                ? 'bg-transparent hover:bg-mtu-navy-50/50 dark:hover:bg-mtu-navy-700/20'
                : 'bg-mtu-navy-50/30 dark:bg-white/[0.02] hover:bg-mtu-navy-50/60 dark:hover:bg-mtu-navy-700/20'
            } ${
              dept.attendanceRate >= 70
                ? 'border-l-2 border-l-emerald-400/50'
                : dept.attendanceRate >= 50
                  ? 'border-l-2 border-l-amber-400/50'
                  : 'border-l-2 border-l-red-400/50'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              {/* Row number — color-coded by attendance */}
              <span className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 shadow-sm ${getRowNumberClass(dept.attendanceRate)}`}>
                {index + 1}
              </span>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-mtu-navy-900 dark:text-white font-medium truncate">
                    {dept.departmentName}
                  </h4>
                  {dept.departmentCode && (
                    <Badge variant="secondary" size="sm">
                      {dept.departmentCode}
                    </Badge>
                  )}
                  {dept.studentsAtRisk > 0 && (
                    <Badge variant="warning" size="sm">
                      <AlertTriangle className="w-3 h-3 mr-1" />
                      {dept.studentsAtRisk} riskli
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-4 mt-2 text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {dept.studentCount} öğrenci
                  </span>
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    {dept.courseCount} ders
                  </span>
                  {dept.adminName && (
                    <span className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400 truncate">
                      {dept.adminName}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 ml-4">
                <div className="text-right">
                  <p
                    className={`text-lg font-bold ${getRiskTextClass(dept.attendanceRate)}`}
                  >
                    %{dept.attendanceRate.toFixed(1)}
                  </p>
                  <p className="text-xs text-mtu-gray-500">katılım</p>
                </div>
                <ProgressRing
                  value={dept.attendanceRate}
                  size={48}
                  strokeWidth={5}
                  color={getRiskColor(dept.attendanceRate)}
                  showValue={false}
                />
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}

function DepartmentOverviewSkeleton() {
  return (
    <GlassCard variant="light" padding="none" className="border-l-4 border-l-mtu-navy-500">
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
          <div className="space-y-1">
            <div className="h-5 w-32 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            <div className="h-3 w-20 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="divide-y divide-mtu-gray-100 dark:divide-white/5">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
                <div className="space-y-2">
                  <div className="h-4 w-40 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                  <div className="h-3 w-56 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                </div>
              </div>
              <div className="h-12 w-12 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
