'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY STATS CARD COMPONENT
// Displays detailed faculty statistics
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import {
  Building,
  Building2,
  BookOpen,
  GraduationCap,
  Users,
  Calendar,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import type { FacultyAttendanceOverview } from '@/types/admin.types';

interface FacultyStatsCardProps {
  overview: FacultyAttendanceOverview | undefined;
  isLoading?: boolean;
}

export default function FacultyStatsCard({
  overview,
  isLoading,
}: FacultyStatsCardProps) {
  if (isLoading || !overview) {
    return <FacultyStatsCardSkeleton />;
  }

  const totalStudentsAtRisk = overview.departmentSummaries.reduce(
    (sum, d) => sum + d.studentsAtRisk,
    0
  );

  return (
    <GlassCard variant="gradient" padding="lg">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        {/* Faculty Info */}
        <div className="flex items-start gap-4">
          <div className="p-4 rounded-2xl bg-mtu-navy-500/30 border border-white/10">
            <Building className="w-10 h-10 text-mtu-turquoise-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-white">
                {overview.facultyName}
              </h2>
              <Badge variant="success" size="md">
                Aktif
              </Badge>
            </div>
            <p className="text-mtu-gray-400 mt-1">
              {overview.totalDepartments} Bölüm • {overview.totalCourses} Ders
            </p>
            {totalStudentsAtRisk > 0 && (
              <Badge variant="warning" size="sm" className="mt-2">
                <AlertTriangle className="w-3 h-3 mr-1" />
                {totalStudentsAtRisk} öğrenci risk altında
              </Badge>
            )}
          </div>
        </div>

        {/* Attendance Rate */}
        <div className="flex items-center gap-4">
          <ProgressRing
            value={overview.overallAttendanceRate}
            size={80}
            strokeWidth={8}
            color={
              overview.overallAttendanceRate >= 70
                ? '#22c55e'
                : overview.overallAttendanceRate >= 50
                ? '#f59e0b'
                : '#ef4444'
            }
          />
          <div>
            <p className="text-3xl font-bold text-white">
              %{overview.overallAttendanceRate.toFixed(1)}
            </p>
            <p className="text-sm text-mtu-gray-400">Genel Katılım Oranı</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Building2 className="w-5 h-5 text-mtu-navy-400" />
            <span className="text-2xl font-bold text-white">
              {overview.totalDepartments}
            </span>
          </div>
          <p className="text-sm text-mtu-gray-400">Bölüm</p>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <GraduationCap className="w-5 h-5 text-mtu-turquoise-400" />
            <span className="text-2xl font-bold text-white">
              {overview.totalStudents.toLocaleString('tr-TR')}
            </span>
          </div>
          <p className="text-sm text-mtu-gray-400">Öğrenci</p>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Users className="w-5 h-5 text-emerald-400" />
            <span className="text-2xl font-bold text-white">
              {overview.totalTeachers}
            </span>
          </div>
          <p className="text-sm text-mtu-gray-400">Öğretmen</p>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Calendar className="w-5 h-5 text-amber-400" />
            <span className="text-2xl font-bold text-white">
              {overview.totalSessions.toLocaleString('tr-TR')}
            </span>
          </div>
          <p className="text-sm text-mtu-gray-400">Oturum</p>
        </div>
      </div>
    </GlassCard>
  );
}

function FacultyStatsCardSkeleton() {
  return (
    <GlassCard variant="gradient" padding="lg">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-18 h-18 rounded-2xl bg-white/10 animate-pulse" />
          <div className="space-y-2">
            <div className="w-48 h-7 bg-white/10 rounded animate-pulse" />
            <div className="w-32 h-4 bg-white/10 rounded animate-pulse" />
          </div>
        </div>
        <div className="w-20 h-20 rounded-full bg-white/10 animate-pulse" />
      </div>
      <div className="grid grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="text-center">
            <div className="w-16 h-8 mx-auto bg-white/10 rounded animate-pulse" />
            <div className="w-12 h-3 mx-auto mt-2 bg-white/10 rounded animate-pulse" />
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
