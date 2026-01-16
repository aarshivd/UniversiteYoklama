'use client';

import { motion } from 'framer-motion';
import { Users, BookOpen, Clock, MapPin, Play, ChevronRight, AlertTriangle, Beaker } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import type { TeacherCourse, ScheduleDay } from '../types';
import { courseTypeConfig, dayNames } from '../types';

interface TeacherCourseCardProps {
  course: TeacherCourse;
  onStartSession: (courseId: number) => void;
  onViewDetails: (course: TeacherCourse) => void;
}

const getAttendanceColor = (rate: number): string => {
  if (rate >= 80) return 'text-emerald-400';
  if (rate >= 60) return 'text-amber-400';
  return 'text-red-400';
};

const getAttendanceBgColor = (rate: number): string => {
  if (rate >= 80) return 'bg-emerald-500';
  if (rate >= 60) return 'bg-amber-500';
  return 'bg-red-500';
};

export default function TeacherCourseCard({ course, onStartSession, onViewDetails }: TeacherCourseCardProps) {
  const typeConfig = courseTypeConfig[course.courseType];
  const hasRiskStudents = (course.riskStudentsCount || 0) > 0;

  // Get schedule summary from session templates
  const getScheduleSummary = (): string => {
    if (!course.sessionTemplates || course.sessionTemplates.length === 0) {
      return course.scheduleSummary || 'Program bilgisi yok';
    }

    const uniqueDays = [...new Set(course.sessionTemplates.map(s => s.dayOfWeek))];
    const dayLabels = uniqueDays
      .sort((a, b) => a - b)
      .map(day => dayNames[day] || '')
      .filter(Boolean);

    return dayLabels.join(', ');
  };

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <GlassCard
        variant="default"
        padding="none"
        hover="glow"
        className={hasRiskStudents ? 'border-amber-500/30' : ''}
      >
        <div className="p-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <Badge variant="outline" size="xs">
                  {course.courseCode}
                </Badge>
                <Badge
                  variant="soft"
                  size="xs"
                  className={typeConfig.bgColor}
                >
                  <span className={typeConfig.color}>{typeConfig.label}</span>
                </Badge>
                {hasRiskStudents && (
                  <Badge variant="warning" size="xs" className="flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {course.riskStudentsCount} Riskli
                  </Badge>
                )}
              </div>
              <h3 className="text-base font-semibold text-white truncate">
                {course.courseName}
              </h3>
            </div>

            {/* Attendance Rate */}
            {course.averageAttendance !== undefined && course.averageAttendance > 0 && (
              <div className="text-right shrink-0">
                <div className={`text-2xl font-bold ${getAttendanceColor(course.averageAttendance)}`}>
                  %{course.averageAttendance.toFixed(0)}
                </div>
                <div className="text-xs text-mtu-gray-500">katılım</div>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
              <Users className="w-4 h-4 text-mtu-turquoise-400" />
              <span>{course.studentCount} öğrenci</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
              <BookOpen className="w-4 h-4 text-mtu-turquoise-400" />
              <span>{course.totalSessionCount} oturum</span>
            </div>
          </div>

          {/* Schedule */}
          <div className="flex items-center gap-2 text-sm text-mtu-gray-400 mb-4">
            <Clock className="w-4 h-4" />
            <span className="truncate">{getScheduleSummary()}</span>
          </div>

          {/* Session Types */}
          {course.courseType === 'Both' && (
            <div className="flex gap-2 mb-4">
              <div className="flex-1 p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-center">
                <div className="flex items-center justify-center gap-1 text-xs text-blue-400 mb-1">
                  <BookOpen className="w-3 h-3" />
                  Teorik
                </div>
                <div className="text-sm font-semibold text-white">
                  {course.theoreticalSessionCount} oturum
                </div>
                {course.theoreticalAbsenceLimit && (
                  <div className="text-xs text-mtu-gray-500">
                    Limit: {course.theoreticalAbsenceLimit}
                  </div>
                )}
              </div>
              <div className="flex-1 p-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-center">
                <div className="flex items-center justify-center gap-1 text-xs text-purple-400 mb-1">
                  <Beaker className="w-3 h-3" />
                  Uygulama
                </div>
                <div className="text-sm font-semibold text-white">
                  {course.practicalSessionCount} oturum
                </div>
                {course.practicalAbsenceLimit && (
                  <div className="text-xs text-mtu-gray-500">
                    Limit: {course.practicalAbsenceLimit}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Attendance Progress */}
          {course.averageAttendance !== undefined && course.averageAttendance > 0 && (
            <div className="mb-4">
              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(course.averageAttendance, 100)}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={`h-full rounded-full ${getAttendanceBgColor(course.averageAttendance)}`}
                />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              variant="turquoise"
              size="sm"
              className="flex-1"
              onClick={() => onStartSession(course.id)}
            >
              <Play className="w-4 h-4 mr-1" />
              Yoklama Başlat
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onViewDetails(course)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}
