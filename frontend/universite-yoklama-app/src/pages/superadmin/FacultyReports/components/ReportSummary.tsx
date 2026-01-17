'use client';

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
import { ProgressRing } from '@/components/atoms/ProgressRing';
import type { DepartmentAttendanceSummary } from '@/types/admin.types';

interface ReportSummaryProps {
  stats: {
    totalDepartments: number;
    totalCourses: number;
    totalStudents: number;
    totalTeachers: number;
    overallAttendanceRate: number;
    totalStudentsAtRisk: number;
  };
  topPerformers: DepartmentAttendanceSummary[];
  bottomPerformers: DepartmentAttendanceSummary[];
  isLoading: boolean;
}

export default function ReportSummary({
  stats,
  topPerformers,
  bottomPerformers,
  isLoading,
}: ReportSummaryProps) {
  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard
          title="Bölümler"
          value={stats.totalDepartments}
          icon={<Building2 className="w-5 h-5" />}
          iconBgColor="bg-mtu-turquoise-500/20"
          iconColor="text-mtu-turquoise-400"
        />
        <StatCard
          title="Dersler"
          value={stats.totalCourses}
          icon={<BookOpen className="w-5 h-5" />}
          iconBgColor="bg-blue-500/20"
          iconColor="text-blue-400"
        />
        <StatCard
          title="Öğrenciler"
          value={stats.totalStudents}
          icon={<GraduationCap className="w-5 h-5" />}
          iconBgColor="bg-purple-500/20"
          iconColor="text-purple-400"
        />
        <StatCard
          title="Öğretmenler"
          value={stats.totalTeachers}
          icon={<Users className="w-5 h-5" />}
          iconBgColor="bg-green-500/20"
          iconColor="text-green-400"
        />
        <StatCard
          title="Katılım"
          value={`%${stats.overallAttendanceRate.toFixed(1)}`}
          icon={<TrendingUp className="w-5 h-5" />}
          iconBgColor="bg-yellow-500/20"
          iconColor="text-yellow-400"
        />
        <StatCard
          title="Riskli Öğrenci"
          value={stats.totalStudentsAtRisk}
          icon={<AlertTriangle className="w-5 h-5" />}
          iconBgColor="bg-red-500/20"
          iconColor="text-red-400"
        />
      </div>

      {/* Top & Bottom Performers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performers */}
        <GlassCard variant="solid" padding="md">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-green-500/20">
              <TrendingUp className="w-5 h-5 text-green-400" />
            </div>
            <h3 className="text-white font-semibold">En İyi Performans</h3>
          </div>
          <div className="space-y-3">
            {topPerformers.map((dept, index) => (
              <motion.div
                key={dept.departmentId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center justify-between p-3 rounded-lg bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                    <span className="text-green-400 font-bold text-sm">{index + 1}</span>
                  </div>
                  <div>
                    <p className="text-white font-medium">{dept.departmentName}</p>
                    <p className="text-xs text-mtu-gray-400">
                      {dept.studentCount} öğrenci • {dept.courseCount} ders
                    </p>
                  </div>
                </div>
                <ProgressRing
                  value={dept.attendanceRate}
                  size={48}
                  strokeWidth={4}
                  color="#22c55e"
                  showLabel
                />
              </motion.div>
            ))}
            {topPerformers.length === 0 && (
              <p className="text-center text-mtu-gray-400 py-4">Veri bulunamadı</p>
            )}
          </div>
        </GlassCard>

        {/* Bottom Performers */}
        <GlassCard variant="solid" padding="md">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-red-500/20">
              <TrendingDown className="w-5 h-5 text-red-400" />
            </div>
            <h3 className="text-white font-semibold">Geliştirilmeli</h3>
          </div>
          <div className="space-y-3">
            {bottomPerformers.map((dept, index) => (
              <motion.div
                key={dept.departmentId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center justify-between p-3 rounded-lg bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-red-400" />
                  </div>
                  <div>
                    <p className="text-white font-medium">{dept.departmentName}</p>
                    <p className="text-xs text-mtu-gray-400">
                      {dept.studentsAtRisk} riskli öğrenci
                    </p>
                  </div>
                </div>
                <ProgressRing
                  value={dept.attendanceRate}
                  size={48}
                  strokeWidth={4}
                  color={dept.attendanceRate < 70 ? '#ef4444' : '#f59e0b'}
                  showLabel
                />
              </motion.div>
            ))}
            {bottomPerformers.length === 0 && (
              <p className="text-center text-mtu-gray-400 py-4">Veri bulunamadı</p>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
