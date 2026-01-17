'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT LIST COMPONENT
// List of departments with statistics
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Building2, Users, BookOpen, AlertTriangle, ChevronRight, UserCheck } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import type { DepartmentAttendanceSummary } from '@/types/admin.types';

interface DepartmentListProps {
  departments: DepartmentAttendanceSummary[] | undefined;
  isLoading?: boolean;
}

export default function DepartmentList({ departments, isLoading }: DepartmentListProps) {
  const navigate = useNavigate();

  if (isLoading || !departments) {
    return <DepartmentListSkeleton />;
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-mtu-navy-500/20">
              <Building2 className="w-5 h-5 text-mtu-navy-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold">Bölümler</h3>
              <p className="text-sm text-mtu-gray-400">{departments.length} bölüm</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/superadmin/departments')}
          >
            Tümünü Yönet
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>

      {/* Department Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
        {sortedDepartments.map((dept, index) => (
          <motion.div
            key={dept.departmentId}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            className="p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all cursor-pointer"
            onClick={() => navigate(`/superadmin/departments/${dept.departmentId}`)}
          >
            <div className="flex items-start justify-between">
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
                </div>

                {dept.adminName ? (
                  <p className="text-sm text-mtu-turquoise-400 mt-1 flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5" />
                    {dept.adminName}
                  </p>
                ) : (
                  <p className="text-sm text-mtu-gray-500 mt-1">Danışman atanmamış</p>
                )}

                <div className="flex items-center gap-4 mt-3 text-xs text-mtu-gray-400">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {dept.studentCount}
                  </span>
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    {dept.courseCount}
                  </span>
                  {dept.studentsAtRisk > 0 && (
                    <span className="flex items-center gap-1 text-amber-400">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {dept.studentsAtRisk}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center ml-4">
                <ProgressRing
                  value={dept.attendanceRate}
                  size={48}
                  strokeWidth={4}
                  color={
                    dept.attendanceRate >= 70
                      ? '#22c55e'
                      : dept.attendanceRate >= 50
                      ? '#f59e0b'
                      : '#ef4444'
                  }
                />
                <span
                  className={`text-xs font-medium mt-1 ${
                    dept.attendanceRate >= 70
                      ? 'text-emerald-400'
                      : dept.attendanceRate >= 50
                      ? 'text-amber-400'
                      : 'text-red-400'
                  }`}
                >
                  %{dept.attendanceRate.toFixed(0)}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}

function DepartmentListSkeleton() {
  return (
    <GlassCard variant="solid" padding="none">
      <div className="p-4 border-b border-white/10">
        <div className="h-6 w-32 bg-white/10 rounded animate-pulse" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="p-4 rounded-xl bg-white/5 border border-white/10"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-2 flex-1">
                <div className="h-5 w-40 bg-white/10 rounded animate-pulse" />
                <div className="h-4 w-24 bg-white/10 rounded animate-pulse" />
                <div className="h-3 w-32 bg-white/10 rounded animate-pulse" />
              </div>
              <div className="w-12 h-12 rounded-full bg-white/10 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
