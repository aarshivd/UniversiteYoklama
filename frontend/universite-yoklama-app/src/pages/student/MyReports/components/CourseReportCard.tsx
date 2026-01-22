'use client';

import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, AlertTriangle, BookOpen, Beaker } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import type { StudentCourseReport } from '../types';
import { riskLevelConfig, trendConfig } from '../types';

interface CourseReportCardProps {
  course: StudentCourseReport;
}

const ProgressBar = ({ value, color }: { value: number; color: string }) => (
  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
    <motion.div
      initial={{ width: 0 }}
      animate={{ width: `${Math.min(value, 100)}%` }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      className={`h-full rounded-full ${color}`}
    />
  </div>
);

const getProgressColor = (rate: number): string => {
  if (rate >= 80) return 'bg-emerald-500';
  if (rate >= 60) return 'bg-amber-500';
  return 'bg-red-500';
};

const getRateColor = (rate: number): string => {
  if (rate >= 80) return 'text-emerald-400';
  if (rate >= 60) return 'text-amber-400';
  return 'text-red-400';
};

export default function CourseReportCard({ course }: Readonly<CourseReportCardProps>) {
  const riskConfig = riskLevelConfig[course.riskLevel];
  const trend = trendConfig[course.trend];

  const TrendIcon = trend.icon === 'up' ? TrendingUp :
                    trend.icon === 'down' ? TrendingDown : Minus;

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <GlassCard variant="default" padding="none" hover="glow">
        <div className="p-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" size="xs">
                  {course.courseCode}
                </Badge>
                {course.isAtRisk && (
                  <Badge variant="error" size="xs" className="flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    Riskli
                  </Badge>
                )}
              </div>
              <h3 className="text-base font-semibold text-white truncate">
                {course.courseName}
              </h3>
              <p className="text-xs text-mtu-gray-400 truncate">
                {course.teacherName}
              </p>
            </div>

            {/* Overall Rate */}
            <div className="text-right shrink-0">
              <div className={`text-2xl font-bold ${getRateColor(course.overallAttendanceRate)}`}>
                %{course.overallAttendanceRate.toFixed(0)}
              </div>
              <div className="flex items-center gap-1 text-xs justify-end mt-1">
                <TrendIcon className={`w-3 h-3 ${trend.color}`} />
                <span className={trend.color}>{trend.label}</span>
              </div>
            </div>
          </div>

          {/* Attendance Details */}
          <div className="space-y-4">
            {/* Theoretical */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2 text-xs text-mtu-gray-400">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Teorik</span>
                </div>
                <span className={`text-xs font-medium ${getRateColor(course.theoreticalAttendanceRate)}`}>
                  {course.attendedTheoreticalSessions}/{course.totalTheoreticalSessions} (%{course.theoreticalAttendanceRate.toFixed(0)})
                </span>
              </div>
              <ProgressBar
                value={course.theoreticalAttendanceRate}
                color={getProgressColor(course.theoreticalAttendanceRate)}
              />
              {course.theoreticalAbsenceLimit && (
                <div className="flex justify-between mt-1 text-xs">
                  <span className="text-mtu-gray-500">Kalan hak:</span>
                  <span className={course.remainingTheoreticalAbsences <= 2 ? 'text-red-400' : 'text-mtu-gray-400'}>
                    {course.remainingTheoreticalAbsences} devamsızlık
                  </span>
                </div>
              )}
            </div>

            {/* Practical */}
            {course.totalPracticalSessions > 0 && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2 text-xs text-mtu-gray-400">
                    <Beaker className="w-3.5 h-3.5" />
                    <span>Uygulama</span>
                  </div>
                  <span className={`text-xs font-medium ${getRateColor(course.practicalAttendanceRate)}`}>
                    {course.attendedPracticalSessions}/{course.totalPracticalSessions} (%{course.practicalAttendanceRate.toFixed(0)})
                  </span>
                </div>
                <ProgressBar
                  value={course.practicalAttendanceRate}
                  color={getProgressColor(course.practicalAttendanceRate)}
                />
                {course.practicalAbsenceLimit && (
                  <div className="flex justify-between mt-1 text-xs">
                    <span className="text-mtu-gray-500">Kalan hak:</span>
                    <span className={course.remainingPracticalAbsences <= 2 ? 'text-red-400' : 'text-mtu-gray-400'}>
                      {course.remainingPracticalAbsences} devamsızlık
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Risk Level Badge */}
          <div className={`mt-4 pt-4 border-t border-white/10`}>
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg ${riskConfig.bgColor} ${riskConfig.borderColor} border`}>
              <div className={`w-2 h-2 rounded-full ${riskConfig.color.replace('text-', 'bg-')}`} />
              <span className={`text-xs font-medium ${riskConfig.color}`}>
                {riskConfig.label}
              </span>
            </div>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}
