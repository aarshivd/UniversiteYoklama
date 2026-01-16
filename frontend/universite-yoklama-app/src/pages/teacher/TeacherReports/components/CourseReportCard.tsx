'use client';

import { motion } from 'framer-motion';
import {
  BookOpen, Users, Calendar, TrendingUp, TrendingDown, Minus,
  AlertTriangle, Beaker
} from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import type { CourseReportData } from '../types';
import { trendConfig } from '../types';

interface CourseReportCardProps {
  course: CourseReportData;
  index: number;
}

const trendIcons = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
};

export default function CourseReportCard({ course, index }: CourseReportCardProps) {
  const trend = trendConfig[course.trend];
  const TrendIcon = trendIcons[trend.icon];

  const getAttendanceColor = (rate: number) => {
    if (rate >= 80) return 'text-emerald-400';
    if (rate >= 60) return 'text-mtu-turquoise-400';
    if (rate >= 40) return 'text-amber-400';
    return 'text-red-400';
  };

  const getProgressColor = (rate: number) => {
    if (rate >= 80) return 'bg-emerald-500';
    if (rate >= 60) return 'bg-mtu-turquoise-500';
    if (rate >= 40) return 'bg-amber-500';
    return 'bg-red-500';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={`
        p-4 rounded-xl border transition-colors
        ${course.studentsAtRisk > 0
          ? 'bg-amber-500/5 border-amber-500/30 hover:bg-amber-500/10'
          : 'bg-white/5 border-white/10 hover:bg-white/10'
        }
      `}
    >
      <div className="flex flex-col lg:flex-row lg:items-start gap-4">
        {/* Course Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <Badge variant="outline" size="xs">
              {course.courseCode}
            </Badge>
            <Badge
              variant="soft"
              size="xs"
              className={trend.bgColor}
            >
              <TrendIcon className={`w-3 h-3 mr-1 ${trend.color}`} />
              <span className={trend.color}>{trend.label}</span>
            </Badge>
            {course.studentsAtRisk > 0 && (
              <Badge variant="warning" size="xs">
                <AlertTriangle className="w-3 h-3 mr-1" />
                {course.studentsAtRisk} riskli
              </Badge>
            )}
          </div>
          <h4 className="font-semibold text-white truncate mb-3">
            {course.courseName}
          </h4>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
              <Users className="w-4 h-4" />
              <span>{course.studentCount} öğrenci</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
              <Calendar className="w-4 h-4" />
              <span>{course.totalSessions} oturum</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <BookOpen className="w-4 h-4 text-blue-400" />
              <span className="text-blue-400">T: {course.theoreticalSessions}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Beaker className="w-4 h-4 text-purple-400" />
              <span className="text-purple-400">U: {course.practicalSessions}</span>
            </div>
          </div>
        </div>

        {/* Attendance Rates */}
        <div className="lg:w-64 space-y-3">
          {/* Overall Rate */}
          <div className="text-center p-3 rounded-xl bg-white/5">
            <div className="flex items-center justify-center gap-2 mb-1">
              <TrendingUp className={`w-4 h-4 ${getAttendanceColor(course.averageAttendanceRate)}`} />
              <span className="text-xs text-mtu-gray-400">Genel Katılım</span>
            </div>
            <p className={`text-2xl font-bold ${getAttendanceColor(course.averageAttendanceRate)}`}>
              %{course.averageAttendanceRate.toFixed(0)}
            </p>
          </div>

          {/* Theoretical/Practical Rates */}
          <div className="grid grid-cols-2 gap-2">
            <div className="text-center p-2 rounded-lg bg-blue-500/10 border border-blue-500/30">
              <p className="text-xs text-blue-400 mb-1">Teorik</p>
              <p className="text-lg font-bold text-blue-400">
                %{course.theoreticalAttendanceRate.toFixed(0)}
              </p>
            </div>
            <div className="text-center p-2 rounded-lg bg-purple-500/10 border border-purple-500/30">
              <p className="text-xs text-purple-400 mb-1">Uygulama</p>
              <p className="text-lg font-bold text-purple-400">
                %{course.practicalAttendanceRate.toFixed(0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-4">
        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${getProgressColor(course.averageAttendanceRate)}`}
            style={{ width: `${Math.min(course.averageAttendanceRate, 100)}%` }}
          />
        </div>
      </div>
    </motion.div>
  );
}
