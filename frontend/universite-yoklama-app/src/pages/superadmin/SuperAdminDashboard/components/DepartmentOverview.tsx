'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT OVERVIEW COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { Building2, Users, BookOpen, TrendingUp, AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import type { DepartmentAttendanceSummary } from '../types';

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
      <GlassCard variant="solid" padding="lg">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Building2 className="w-12 h-12 text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">Bölüm Bulunamadı</h3>
          <p className="text-mtu-gray-400">Henüz kayıtlı bölüm bulunmuyor.</p>
        </div>
      </GlassCard>
    );
  }

  const sortedDepartments = [...departments].sort(
    (a, b) => b.attendanceRate - a.attendanceRate
  );

  return (
    <GlassCard variant="solid" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-mtu-navy-500/20">
            <Building2 className="w-5 h-5 text-mtu-navy-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Bölüm Özeti</h3>
            <p className="text-sm text-mtu-gray-400">{departments.length} bölüm</p>
          </div>
        </div>
      </div>

      {/* Department List */}
      <div className="divide-y divide-white/5 max-h-[400px] overflow-y-auto">
        {sortedDepartments.map((dept, index) => (
          <motion.div
            key={dept.departmentId}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.03 }}
            className="p-4 hover:bg-white/5 transition-colors"
          >
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-white font-medium truncate">
                    {dept.departmentName}
                  </h4>
                  {dept.departmentCode && (
                    <Badge variant="outline" size="sm">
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

                <div className="flex items-center gap-4 mt-2 text-sm text-mtu-gray-400">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {dept.studentCount} öğrenci
                  </span>
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    {dept.courseCount} ders
                  </span>
                  {dept.adminName && (
                    <span className="text-mtu-turquoise-400 truncate">
                      {dept.adminName}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 ml-4">
                <div className="text-right">
                  <p
                    className={`text-lg font-bold ${
                      dept.attendanceRate >= 70
                        ? 'text-emerald-400'
                        : dept.attendanceRate >= 50
                        ? 'text-amber-400'
                        : 'text-red-400'
                    }`}
                  >
                    %{dept.attendanceRate.toFixed(1)}
                  </p>
                  <p className="text-xs text-mtu-gray-500">katılım</p>
                </div>
                <ProgressRing
                  value={dept.attendanceRate}
                  size={40}
                  strokeWidth={4}
                  color={
                    dept.attendanceRate >= 70
                      ? '#22c55e'
                      : dept.attendanceRate >= 50
                      ? '#f59e0b'
                      : '#ef4444'
                  }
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
    <GlassCard variant="solid" padding="none">
      <div className="p-4 border-b border-white/10">
        <div className="h-6 w-32 bg-white/10 rounded animate-pulse" />
      </div>
      <div className="divide-y divide-white/5">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-4 w-40 bg-white/10 rounded animate-pulse" />
                <div className="h-3 w-56 bg-white/10 rounded animate-pulse" />
              </div>
              <div className="h-10 w-10 rounded-full bg-white/10 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
