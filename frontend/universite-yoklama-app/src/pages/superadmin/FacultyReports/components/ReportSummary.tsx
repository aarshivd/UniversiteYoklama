'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// REPORT SUMMARY COMPONENT
// Glassmorphism stats grid with colorful performer cards, dual-theme
// ═══════════════════════════════════════════════════════════════════════════════

import {
  Building2,
  BookOpen,
  Users,
  GraduationCap,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { GlassCard } from '@/components/molecules/GlassCard';
import { StatCard } from '@/components/molecules/StatCard';
import { CircularProgress } from '@/components/atoms/ProgressBar';
import type { DepartmentAttendanceSummary } from '@/types/admin.types';

interface ReportSummaryProps {
  readonly stats: {
    totalDepartments: number;
    totalCourses: number;
    totalStudents: number;
    totalTeachers: number;
    overallAttendanceRate: number;
    totalStudentsAtRisk: number;
  };
  readonly topPerformers: DepartmentAttendanceSummary[];
  readonly bottomPerformers: DepartmentAttendanceSummary[];
  readonly isLoading: boolean;
}

export default function ReportSummary({
  stats,
  topPerformers,
  bottomPerformers,
  isLoading,
}: ReportSummaryProps) {
  const getProgressColor = (rate: number): 'success' | 'warning' | 'error' => {
    if (rate >= 70) return 'success';
    if (rate >= 50) return 'warning';
    return 'error';
  };

  // Skeleton loading component
  const StatSkeleton = () => (
    <div className="bg-mtu-navy-100/50 dark:bg-white/5 rounded-xl p-4 animate-pulse">
      <div className="h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-20 mb-2" />
      <div className="h-8 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-16" />
    </div>
  );

  const PerformerSkeleton = () => (
    <div className="flex items-center justify-between p-3 rounded-lg bg-mtu-navy-100/50 dark:bg-white/5 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-mtu-navy-100/50 dark:bg-white/10" />
        <div>
          <div className="h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-32 mb-1" />
          <div className="h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-24" />
        </div>
      </div>
      <div className="w-12 h-12 rounded-full bg-mtu-navy-100/50 dark:bg-white/10" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {isLoading ? (
          <>
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
          </>
        ) : (
          <>
            <StatCard
              title="Bölümler"
              value={stats.totalDepartments}
              icon={Building2}
              variant="turquoise"
            />
            <StatCard
              title="Dersler"
              value={stats.totalCourses}
              icon={BookOpen}
              variant="navy"
            />
            <StatCard
              title="Öğrenciler"
              value={stats.totalStudents}
              icon={GraduationCap}
              variant="success"
            />
            <StatCard
              title="Öğretmenler"
              value={stats.totalTeachers}
              icon={Users}
              variant="gradient"
            />
            <StatCard
              title="Katılım"
              value={`%${stats.overallAttendanceRate.toFixed(1)}`}
              icon={TrendingUp}
              variant="gold"
            />
            <StatCard
              title="Riskli Öğrenci"
              value={stats.totalStudentsAtRisk}
              icon={AlertTriangle}
              variant="orange"
            />
          </>
        )}
      </div>

      {/* Top & Bottom Performers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performers */}
        <GlassCard variant="light" padding="md">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-linear-to-br from-emerald-100 to-emerald-50 dark:from-emerald-500/20 dark:to-emerald-400/10 border border-emerald-200/50 dark:border-emerald-500/20">
              <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">En İyi Performans</h3>
          </div>
          <div className="space-y-3">
            {isLoading ? (
              <>
                <PerformerSkeleton />
                <PerformerSkeleton />
                <PerformerSkeleton />
              </>
            ) : topPerformers.length === 0 ? (
              <p className="text-center text-mtu-gray-500 dark:text-mtu-gray-400 py-4">Veri bulunamadı</p>
            ) : (
              topPerformers.map((dept, index) => (
                <motion.div
                  key={dept.departmentId}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center justify-between p-3 rounded-lg glass-inner bg-mtu-navy-50/20! dark:bg-mtu-navy-800/20!"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-emerald-700 dark:text-emerald-300 font-bold text-sm">{index + 1}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-mtu-navy-900 dark:text-white font-medium truncate">{dept.departmentName}</p>
                      <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                        {dept.studentCount} öğrenci • {dept.courseCount} ders
                      </p>
                    </div>
                  </div>
                  <div className="flex-shrink-0 ml-2">
                    <CircularProgress
                      value={dept.attendanceRate}
                      size={48}
                      strokeWidth={4}
                      color={getProgressColor(dept.attendanceRate)}
                      showPercentage
                      textClassName="text-xs font-bold text-mtu-navy-900 dark:text-white"
                    />
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </GlassCard>

        {/* Bottom Performers */}
        <GlassCard variant="light" padding="md">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-linear-to-br from-orange-100 to-orange-50 dark:from-orange-500/20 dark:to-orange-400/10 border border-orange-200/50 dark:border-orange-500/20">
              <TrendingDown className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Geliştirilmeli</h3>
          </div>
          <div className="space-y-3">
            {isLoading ? (
              <>
                <PerformerSkeleton />
                <PerformerSkeleton />
                <PerformerSkeleton />
              </>
            ) : bottomPerformers.length === 0 ? (
              <p className="text-center text-mtu-gray-500 dark:text-mtu-gray-400 py-4">Veri bulunamadı</p>
            ) : (
              bottomPerformers.map((dept, index) => (
                <motion.div
                  key={dept.departmentId}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center justify-between p-3 rounded-lg glass-inner bg-mtu-navy-50/20! dark:bg-mtu-navy-800/20!"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-500/20 flex items-center justify-center flex-shrink-0">
                      <AlertTriangle className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-mtu-navy-900 dark:text-white font-medium truncate">{dept.departmentName}</p>
                      <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                        {dept.studentsAtRisk} riskli öğrenci
                      </p>
                    </div>
                  </div>
                  <div className="flex-shrink-0 ml-2">
                    <CircularProgress
                      value={dept.attendanceRate}
                      size={48}
                      strokeWidth={4}
                      color={getProgressColor(dept.attendanceRate)}
                      showPercentage
                      textClassName="text-xs font-bold text-mtu-navy-900 dark:text-white"
                    />
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
