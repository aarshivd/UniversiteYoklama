'use client';


import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Calendar,
} from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { GlassCard } from '@/components/molecules/GlassCard';
import type { AdminCourseOverview } from '@/types/report.types';

// ─────────────────────────────────────────────────────────────────────────────

interface DepartmentInsightsPanelProps {
  coursesOverview: AdminCourseOverview[];
  studentsAtRisk?: unknown[];
  summary?: unknown;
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
  isLoading,
}: DepartmentInsightsPanelProps) {
  const { t } = useTranslation();
  // ── Computed Values ──────────────────────────────────────────────────────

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
        </div>
      </GlassCard>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <GlassCard variant="light" padding="md">
      <div className="space-y-5">
        {/* Section 1: Ders Katılım Sıralaması */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-4 h-4 text-mtu-turquoise-500" />
            <h3 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
              {t('admin.courseAttendanceRates')}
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
              <p className="text-sm text-mtu-gray-500 text-center py-3">{t('admin.noCourseData')}</p>
            )}
          </div>
        </div>

        {/* Section 2: Oturum Durumu */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Calendar className="w-4 h-4 text-mtu-turquoise-500" />
            <h3 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
              {t('admin.sessionStatus')}
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-mtu-navy-50/50 dark:bg-white/5 border border-mtu-navy-100/30 dark:border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.completed')}</span>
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
              <span>{t('courses.theoretical')}: <b className="text-mtu-navy-700 dark:text-mtu-gray-200">{sessionStats.theoCourses}</b> {t('admin.courses')}</span>
              <span>{t('courses.practical')}: <b className="text-mtu-orange-600 dark:text-mtu-orange-300">{sessionStats.pracCourses}</b> {t('admin.courses')}</span>
            </div>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
