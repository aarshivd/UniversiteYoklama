'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// REPORT KPI GRID — 5 colorful StatCards for attendance-only metrics
// ═══════════════════════════════════════════════════════════════════════════════

import {
  Calendar,
  ClipboardList,
  TrendingUp,
  AlertTriangle,
  BookOpen,
} from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import type { AttendanceSummaryStats } from '../types';

interface ReportKPIGridProps {
  stats: AttendanceSummaryStats;
  isLoading?: boolean;
}

export default function ReportKPIGrid({ stats, isLoading }: ReportKPIGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="bg-mtu-navy-100/50 dark:bg-white/5 rounded-2xl p-6 animate-pulse">
            <div className="h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-20 mb-3" />
            <div className="h-8 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-16" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      <StatCard
        title="Toplam Oturum"
        value={stats.totalSessions}
        icon={Calendar}
        variant="turquoise"
        subtitle="Açılan oturum sayısı"
      />
      <StatCard
        title="Yoklama Kaydı"
        value={stats.totalAttendanceRecords.toLocaleString('tr-TR')}
        icon={ClipboardList}
        variant="navy"
        subtitle="Toplam yoklama kaydı"
      />
      <StatCard
        title="Katılım Oranı"
        value={`%${stats.overallAttendanceRate.toFixed(1)}`}
        icon={TrendingUp}
        variant="gold"
        subtitle="Genel katılım oranı"
      />
      <StatCard
        title="Riskli Öğrenci"
        value={stats.totalStudentsAtRisk}
        icon={AlertTriangle}
        variant="orange"
        subtitle="Dikkat gerektiren"
      />
      <StatCard
        title="Aktif Ders"
        value={stats.totalCourses}
        icon={BookOpen}
        variant="gradient"
        subtitle="Kayıtlı ders sayısı"
      />
    </div>
  );
}
