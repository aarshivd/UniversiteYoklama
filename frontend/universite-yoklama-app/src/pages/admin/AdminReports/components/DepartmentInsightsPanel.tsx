'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Users,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  BookOpen,
  Calendar,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import type { AdminCourseOverview, StudentAtRiskDetail } from '@/types/report.types';

// ─────────────────────────────────────────────────────────────────────────────

interface ReportSummary {
  totalCourses: number;
  totalStudents: number;
  totalTeachers: number;
  totalSessions: number;
  attendanceRate: number;
  studentsAtRisk: number;
  pendingExcuses: number;
  departmentName: string;
  facultyName: string;
}

interface DepartmentInsightsPanelProps {
  coursesOverview: AdminCourseOverview[];
  studentsAtRisk: StudentAtRiskDetail[];
  summary?: ReportSummary;
  isLoading?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────

const getBarColor = (rate: number): string => {
  if (rate >= 80) return '#16a34a';   // green
  if (rate >= 60) return '#12A7CD';   // turquoise
  if (rate >= 40) return '#EF7F1A';   // orange
  return '#DC2626';                    // red
};

// ═══════════════════════════════════════════════════════════════════════════════

export default function DepartmentInsightsPanel({
  coursesOverview,
  studentsAtRisk,
  summary,
  isLoading,
}: DepartmentInsightsPanelProps) {

  // ── Computed Values ──────────────────────────────────────────────────────

  const { failedCount, riskyCount, safeCount } = useMemo(() => {
    const totalAtRisk = summary?.studentsAtRisk ?? 0;
    const totalStudents = summary?.totalStudents ?? 0;

    // If studentsAtRisk detail array has data, use it for failed/risky breakdown
    if (studentsAtRisk.length > 0) {
      const failed = studentsAtRisk.filter(s => s.riskLevel === 'Exceeded').length;
      const uniqueDetailIds = new Set(studentsAtRisk.map(s => s.studentId));
      const risky = studentsAtRisk.filter(s => s.riskLevel !== 'Exceeded').length;
      // Any risk students counted by overview but not in detail
      const unaccounted = Math.max(0, totalAtRisk - uniqueDetailIds.size);
      return {
        failedCount: failed,
        riskyCount: risky + unaccounted,
        safeCount: Math.max(0, totalStudents - totalAtRisk),
      };
    }

    // No detailed breakdown available — use summary count
    return {
      failedCount: 0,
      riskyCount: totalAtRisk,
      safeCount: Math.max(0, totalStudents - totalAtRisk),
    };
  }, [studentsAtRisk, summary?.totalStudents, summary?.studentsAtRisk]);

  const attentionCourses = useMemo(() => {
    return coursesOverview
      .filter(c => c.studentsAtRisk > 0)
      .sort((a, b) => b.studentsAtRisk - a.studentsAtRisk)
      .slice(0, 6);
  }, [coursesOverview]);

  const sessionStats = useMemo(() => {
    const total = coursesOverview.reduce((s, c) => s + (c.plannedTotalSessionsCount || c.totalSessionsCount), 0);
    const completed = coursesOverview.reduce((s, c) => s + c.completedSessionsCount, 0);
    const theoCourses = coursesOverview.filter(c => c.courseType === 'Theoretical').length;
    const pracCourses = coursesOverview.filter(c => c.courseType === 'Practical').length;
    return { total, completed, theoCourses, pracCourses };
  }, [coursesOverview]);

  const sortedCourses = useMemo(() => {
    return [...coursesOverview].sort((a, b) => b.attendanceRate - a.attendanceRate);
  }, [coursesOverview]);

  // ── Loading State ────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <GlassCard variant="light" padding="md">
        <div className="animate-pulse">
          <div className="h-6 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-48 mb-4" />
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 bg-mtu-navy-50/30 dark:bg-white/5 rounded" />
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3 mt-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-mtu-navy-50/30 dark:bg-white/5 rounded" />
            ))}
          </div>
        </div>
      </GlassCard>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <GlassCard variant="light" padding="md">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* ── Left Column ── */}
        <div className="space-y-5">
          {/* Section 1: Ders Katılım Sıralaması */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="w-4 h-4 text-mtu-turquoise-500" />
              <h3 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                Ders Katılım Oranları
              </h3>
            </div>
            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
              {sortedCourses.map((course, i) => (
                <motion.div
                  key={course.courseId}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-center gap-2"
                >
                  <span className="text-xs font-mono text-mtu-gray-500 dark:text-mtu-gray-400 w-16 shrink-0 truncate" title={course.courseCode}>
                    {course.courseCode}
                  </span>
                  <div className="flex-1 h-5 bg-mtu-navy-100/40 dark:bg-white/10 rounded-full overflow-hidden relative">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: getBarColor(course.attendanceRate) }}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(course.attendanceRate, 2)}%` }}
                      transition={{ duration: 0.5, delay: i * 0.05 }}
                    />
                    <span className="absolute inset-y-0 right-2 flex items-center text-[10px] font-semibold text-mtu-navy-800 dark:text-white/80">
                      %{course.attendanceRate.toFixed(0)}
                    </span>
                  </div>
                </motion.div>
              ))}
              {sortedCourses.length === 0 && (
                <p className="text-sm text-mtu-gray-500 text-center py-3">Ders verisi bulunamadı</p>
              )}
            </div>
          </div>

          {/* Section 4: Oturum Durumu */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-4 h-4 text-mtu-turquoise-500" />
              <h3 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                Oturum Durumu
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-mtu-navy-50/50 dark:bg-white/5 border border-mtu-navy-100/30 dark:border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Tamamlanan</span>
                <span className="text-xs font-semibold text-mtu-navy-900 dark:text-white">
                  {sessionStats.completed} / {sessionStats.total}
                </span>
              </div>
              <div className="h-2 bg-mtu-navy-100/50 dark:bg-white/10 rounded-full overflow-hidden mb-3">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-mtu-turquoise-400 to-mtu-navy-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${sessionStats.total > 0 ? (sessionStats.completed / sessionStats.total) * 100 : 0}%` }}
                  transition={{ duration: 0.6 }}
                />
              </div>
              <div className="flex items-center gap-4 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                <span>Teorik: <b className="text-mtu-navy-700 dark:text-mtu-gray-200">{sessionStats.theoCourses}</b> ders</span>
                <span>Uygulama: <b className="text-mtu-orange-600 dark:text-mtu-orange-300">{sessionStats.pracCourses}</b> ders</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Right Column ── */}
        <div className="space-y-5">
          {/* Section 2: Öğrenci Durum Dağılımı */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
              <h3 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                Öğrenci Durum Dağılımı
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-500/10 border border-emerald-200/40 dark:border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mb-1" />
                <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{safeCount}</p>
                <p className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 font-medium">Başarılı</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-500/10 border border-amber-200/40 dark:border-amber-500/20">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mb-1" />
                <p className="text-lg font-bold text-amber-700 dark:text-amber-300">{riskyCount}</p>
                <p className="text-[10px] text-amber-600/80 dark:text-amber-400/80 font-medium">Riskli</p>
              </div>
              <div className="p-3 rounded-xl bg-red-50/60 dark:bg-red-500/10 border border-red-200/40 dark:border-red-500/20">
                <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 mb-1" />
                <p className="text-lg font-bold text-red-700 dark:text-red-300">{failedCount}</p>
                <p className="text-[10px] text-red-600/80 dark:text-red-400/80 font-medium">Kaldı</p>
              </div>
            </div>
          </div>

          {/* Section 3: Dikkat Gerektiren Dersler */}
          {attentionCourses.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-mtu-orange-500" />
                <h3 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                  Dikkat Gerektiren Dersler
                </h3>
              </div>
              <div className="space-y-2">
                {attentionCourses.map((course, i) => {
                  const borderColor = course.studentsAtRisk > 5
                    ? 'border-l-red-500'
                    : course.studentsAtRisk > 2
                      ? 'border-l-mtu-orange-500'
                      : 'border-l-amber-400';
                  return (
                    <motion.div
                      key={course.courseId}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.06 }}
                      className={`flex items-center gap-3 p-2.5 rounded-lg border-l-[3px] ${borderColor} bg-mtu-navy-50/50 dark:bg-white/5 hover:bg-mtu-navy-100/50 dark:hover:bg-white/10 transition-colors`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">
                          {course.courseCode} — {course.courseName}
                        </p>
                        <p className="text-[10px] text-mtu-gray-500 dark:text-mtu-gray-400">
                          {course.teacherName}
                        </p>
                      </div>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-mtu-orange-100 dark:bg-mtu-orange-500/20 text-mtu-orange-700 dark:text-mtu-orange-300 shrink-0">
                        {course.studentsAtRisk} riskli
                      </span>
                      <ProgressRing
                        value={course.attendanceRate}
                        size={36}
                        strokeWidth={3}
                        color={getBarColor(course.attendanceRate)}
                      />
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  );
}
