'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT LIST COMPONENT
// Glassmorphism department cards with row numbering, colorful badges, dual-theme
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Building2, Users, BookOpen, AlertTriangle, ChevronRight, UserCheck } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { CircularProgress } from '@/components/atoms/ProgressBar';
import type { DepartmentAttendanceSummary } from '@/types/admin.types';
import DepartmentDetailModal from './DepartmentDetailModal';

/** Map attendance rate to CircularProgress color */
const getProgressColor = (rate: number): 'success' | 'warning' | 'error' => {
  
  if (rate >= 70) return 'success';
  if (rate >= 50) return 'warning';
  return 'error';
};

interface DepartmentListProps {
  departments: DepartmentAttendanceSummary[] | undefined;
  isLoading?: boolean;
}

export default function DepartmentList({ departments, isLoading }: DepartmentListProps) {
  const navigate = useNavigate();
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);

  if (isLoading || !departments) {
    return <DepartmentListSkeleton />;
  }

  if (departments.length === 0) {
    return (
      <GlassCard variant="light" padding="lg">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Building2 className="w-12 h-12 text-mtu-gray-400 dark:text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-mtu-navy-900 dark:text-white mb-2">Bölüm Bulunamadı</h3>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Henüz kayıtlı bölüm bulunmuyor.</p>
        </div>
      </GlassCard>
    );
  }

  const sortedDepartments = [...departments].sort(
    (a, b) => b.attendanceRate - a.attendanceRate
  );

  return (
    <>
      <GlassCard variant="light" padding="none" className="overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
                <Building2 className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-400" />
              </div>
              <div>
                <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Bölümler</h3>
                <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{departments.length} bölüm</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/superadmin/departments')}
              className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400 hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10"
            >
              Tümünü Yönet
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>

        {/* Department Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4">
          {sortedDepartments.map((dept, index) => (
            <motion.div
              key={dept.departmentId}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
              className="p-4 rounded-xl glass-inner bg-mtu-navy-50/20! dark:bg-mtu-navy-800/20! hover:shadow-[0_4px_20px_rgba(38,47,89,0.12)] hover:bg-mtu-turquoise-50/40! dark:hover:bg-mtu-turquoise-500/10! hover:border-mtu-turquoise-400/40 hover:-translate-y-0.5 transition-all cursor-pointer"
              onClick={() => setSelectedDeptId(dept.departmentId)}
            >
              <div className="flex items-start gap-3">
                {/* Row number */}
                <span className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5 bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-700 dark:text-mtu-turquoise-300">
                  {index + 1}
                </span>

                {/* Content */}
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
                  </div>

                  {dept.adminName ? (
                    <p className="text-sm text-mtu-turquoise-600 dark:text-mtu-turquoise-400 mt-1 flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5" />
                      {dept.adminName}
                    </p>
                  ) : (
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">Danışman atanmamış</p>
                  )}

                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <Badge variant="info" size="sm">
                      <Users className="w-3 h-3 mr-1" />
                      {dept.studentCount} öğrenci
                    </Badge>
                    <Badge variant="primary" size="sm">
                      <BookOpen className="w-3 h-3 mr-1" />
                      {dept.courseCount} ders
                    </Badge>
                    {dept.studentsAtRisk > 0 && (
                      <Badge variant="danger" size="sm">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        {dept.studentsAtRisk} risk
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Attendance progress */}
                <div className="flex flex-col items-center ml-2 flex-shrink-0">
                  <CircularProgress
                    value={dept.attendanceRate}
                    size={48}
                    strokeWidth={4}
                    color={getProgressColor(dept.attendanceRate)}
                    showPercentage
                    textClassName="text-xs font-bold text-mtu-navy-900 dark:text-white"
                  />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </GlassCard>

      {/* Department Detail Drawer */}
      <DepartmentDetailModal
        departmentId={selectedDeptId}
        onClose={() => setSelectedDeptId(null)}
      />
    </>
  );
}

function DepartmentListSkeleton() {
  return (
    <GlassCard variant="light" padding="none">
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
          <div className="space-y-1">
            <div className="h-5 w-24 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            <div className="h-3 w-16 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="p-4 rounded-xl glass-inner bg-mtu-navy-50/20! dark:bg-mtu-navy-800/20!">
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                <div className="h-3 w-1/2 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                <div className="flex gap-2">
                  <div className="w-20 h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded-full animate-pulse" />
                  <div className="w-16 h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded-full animate-pulse" />
                </div>
              </div>
              <div className="w-12 h-12 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse flex-shrink-0" />
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
