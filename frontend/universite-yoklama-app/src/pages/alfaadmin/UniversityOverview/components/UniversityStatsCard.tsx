'use client';

import {
  Building,
  Building2,
  BookOpen,
  Users,
  GraduationCap,
  TrendingUp,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { CircularProgress } from '@/components/atoms/ProgressBar';
import { Spinner } from '@/components/atoms/Spinner';
import type { UniversityAttendanceOverview } from '@/types/admin.types';

interface UniversityStatsCardProps {
  overview: UniversityAttendanceOverview | undefined;
  isLoading: boolean;
}

export default function UniversityStatsCard({
  overview,
  isLoading,
}: UniversityStatsCardProps) {
  if (isLoading) {
    return (
      <GlassCard variant="strong" padding="lg">
        <div className="flex items-center justify-center py-8">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  if (!overview) {
    return (
      <GlassCard variant="strong" padding="lg">
        <div className="text-center py-8">
          <p className="text-mtu-gray-400">Veri yüklenemedi</p>
        </div>
      </GlassCard>
    );
  }

  const getAttendanceColor = (rate: number): 'success' | 'warning' | 'error' => {
    if (rate >= 85) return 'success';
    if (rate >= 70) return 'warning';
    return 'error';
  };

  return (
    <GlassCard variant="strong" padding="lg">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 rounded-xl bg-mtu-turquoise-500/20">
          <Building className="w-6 h-6 text-mtu-turquoise-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Üniversite Özeti</h2>
          <p className="text-mtu-gray-400">Genel istatistikler</p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row items-center gap-8">
        {/* Attendance Ring */}
        <div className="flex-shrink-0">
          <CircularProgress
            value={overview.overallAttendanceRate}
            size={160}
            strokeWidth={12}
            color={getAttendanceColor(overview.overallAttendanceRate)}
            showPercentage
          />
          <p className="text-center text-mtu-gray-400 mt-2">Genel Katılım</p>
        </div>

        {/* Stats Grid */}
        <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-white/5 text-center">
            <Building className="w-6 h-6 text-mtu-turquoise-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{overview.totalFaculties}</p>
            <p className="text-sm text-mtu-gray-400">Fakülte</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 text-center">
            <Building2 className="w-6 h-6 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{overview.totalDepartments}</p>
            <p className="text-sm text-mtu-gray-400">Bölüm</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 text-center">
            <BookOpen className="w-6 h-6 text-purple-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{overview.totalCourses}</p>
            <p className="text-sm text-mtu-gray-400">Ders</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 text-center">
            <GraduationCap className="w-6 h-6 text-green-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{overview.totalStudents}</p>
            <p className="text-sm text-mtu-gray-400">Öğrenci</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 text-center">
            <Users className="w-6 h-6 text-yellow-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{overview.totalTeachers}</p>
            <p className="text-sm text-mtu-gray-400">Öğretmen</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 text-center">
            <TrendingUp className="w-6 h-6 text-pink-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{overview.totalSessions}</p>
            <p className="text-sm text-mtu-gray-400">Oturum</p>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
