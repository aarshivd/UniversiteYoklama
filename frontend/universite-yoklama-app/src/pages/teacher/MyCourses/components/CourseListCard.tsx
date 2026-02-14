'use client';

import { Users, BookOpen, Calendar, AlertTriangle, Beaker, Building } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';
import type { TeacherCourse } from '../types';
import { courseTypeConfig, dayNames } from '../types';

interface CourseListCardProps {
  readonly course: TeacherCourse;
  readonly onClick: (course: TeacherCourse) => void;
}

export default function CourseListCard({
  course,
  onClick,
}: Readonly<CourseListCardProps>) {
  const reducedMotion = usePrefersReducedMotion();
  const typeConfig = courseTypeConfig[course.courseType];
  const hasRiskStudents = course.riskStudentsCount > 0;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick(course)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(course); } }}
      className="cursor-pointer"
      aria-label={`${course.courseName} - ${course.courseCode} detaylarını görüntüle`}
    >
      <GlassCard
        variant="default"
        padding="none"
        hover="glow"
        className={cn(hasRiskStudents && 'border-amber-500/30')}
        whileHover={reducedMotion ? undefined : { scale: 1.01 }}
        transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 20 }}
      >
        <div className="p-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <Badge variant="outline" size="xs">
                  {course.courseCode}
                </Badge>
                <Badge variant="default" size="xs" className={typeConfig.bgColor}>
                  <span className={typeConfig.color}>{typeConfig.label}</span>
                </Badge>
                {hasRiskStudents && (
                  <Badge variant="warning" size="xs" className="flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                    {course.riskStudentsCount} Riskli
                  </Badge>
                )}
                {course.hasActiveSession && (
                  <Badge variant="success" size="xs" className="flex items-center gap-1">
                    <span
                      className={cn(
                        'w-2 h-2 rounded-full bg-emerald-400',
                        !reducedMotion && 'animate-pulse'
                      )}
                      aria-hidden="true"
                    />
                    Aktif
                  </Badge>
                )}
              </div>
              <h3 className="text-base font-semibold text-mtu-navy-900 dark:text-white truncate">
                {course.courseName}
              </h3>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="flex items-center gap-2 text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
              <Users className="w-4 h-4 text-mtu-turquoise-400" aria-hidden="true" />
              <span>{course.studentCount} öğrenci</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
              <BookOpen className="w-4 h-4 text-mtu-turquoise-400" aria-hidden="true" />
              <span>{course.totalSessionCount} oturum</span>
            </div>
          </div>

          {/* Session Schedule */}
          <div className="space-y-1.5">
            {course.sessionTemplates && course.sessionTemplates.length > 0 ? (
              <>
                {course.sessionTemplates.slice(0, 3).map((session, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                    <Calendar className="w-3.5 h-3.5 text-mtu-turquoise-400 shrink-0" aria-hidden="true" />
                    <span className="font-medium text-mtu-navy-800 dark:text-white">
                      {dayNames[session.dayOfWeek]}
                    </span>
                    <span>{session.startTime}-{session.endTime}</span>
                    <Badge variant="default" size="xs" className={session.sessionType === 'Theoretical' ? 'bg-blue-500/10' : 'bg-purple-500/10'}>
                      <span className={session.sessionType === 'Theoretical' ? 'text-blue-400' : 'text-purple-400'}>
                        {session.sessionType === 'Theoretical' ? 'T' : 'U'}
                      </span>
                    </Badge>
                    <div className="flex items-center gap-1 text-mtu-gray-500 truncate ml-auto">
                      <Building className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{session.classroomName}</span>
                    </div>
                  </div>
                ))}
                {course.sessionTemplates.length > 3 && (
                  <p className="text-xs text-mtu-gray-500 pl-5">
                    +{course.sessionTemplates.length - 3} daha...
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center gap-2 text-xs text-mtu-gray-500">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{course.scheduleSummary || 'Program bilgisi yok'}</span>
              </div>
            )}
          </div>

          {/* Session Types for Both */}
          {course.courseType === 'Both' && (
            <div className="flex gap-2 mt-3">
              <div className="flex-1 p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-center">
                <div className="flex items-center justify-center gap-1 text-xs text-blue-400">
                  <BookOpen className="w-3 h-3" aria-hidden="true" />
                  <span>Teorik: {course.theoreticalSessionCount}</span>
                </div>
              </div>
              <div className="flex-1 p-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-center">
                <div className="flex items-center justify-center gap-1 text-xs text-purple-400">
                  <Beaker className="w-3 h-3" aria-hidden="true" />
                  <span>Uygulama: {course.practicalSessionCount}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
