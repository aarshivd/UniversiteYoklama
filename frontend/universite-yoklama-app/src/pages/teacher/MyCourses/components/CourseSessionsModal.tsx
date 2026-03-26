'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useMemo } from 'react';
import { Calendar, Clock, Users, BookOpen, MapPin, Beaker, AlertTriangle, Zap } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { TeacherCourse } from '../types';
import { dayNames, courseTypeConfig } from '../types';
import type { SessionTemplate, SingleSession } from '@/types/course.types';

interface CourseSessionsModalProps {
  readonly course: TeacherCourse | null;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

const sessionTypeColors = {
  Theoretical: {
    bg: 'bg-mtu-turquoise-100/60 dark:bg-mtu-turquoise-500/15',
    border: 'border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/25',
    text: 'text-mtu-turquoise-700 dark:text-mtu-turquoise-400',
    icon: BookOpen,
  },
  Practical: {
    bg: 'bg-mtu-orange-100/60 dark:bg-mtu-orange-500/15',
    border: 'border-mtu-orange-200/50 dark:border-mtu-orange-500/25',
    text: 'text-mtu-orange-700 dark:text-mtu-orange-400',
    icon: Beaker,
  },
} as const;

export default function CourseSessionsModal({
  course,
  isOpen,
  onClose,
}: Readonly<CourseSessionsModalProps>) {
  const { t } = useTranslation();
  const sessionsByDay = useMemo(() => {
  
    if (!course?.sessionTemplates?.length) return [];

    const grouped: Record<number, SessionTemplate[]> = {};
    for (const session of course.sessionTemplates) {
      if (!grouped[session.dayOfWeek]) {
        grouped[session.dayOfWeek] = [];
      }
      grouped[session.dayOfWeek]!.push(session);
    }

    return Object.entries(grouped)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([day, sessions]) => ({
        dayOfWeek: Number(day),
        dayName: dayNames[Number(day)] || '',
        sessions: sessions.sort((a, b) => a.startTime.localeCompare(b.startTime)),
      }));
  }, [course?.sessionTemplates]);

  const singleSessions = useMemo(() => {
  
    if (!course?.singleSessions?.length) return [];
    return [...course.singleSessions].sort((a, b) =>
      a.startDateTime.localeCompare(b.startDateTime)
    );
  }, [course?.singleSessions]);

  if (!course) return null;

  const typeConfig = courseTypeConfig[course.courseType];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={course.courseName}
      description={course.courseCode}
      size="3xl"
    >
      <div className="space-y-6">
        {/* Course Summary Band */}
        <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl bg-mtu-navy-50/50 dark:bg-white/5 border border-mtu-navy-100/30 dark:border-white/8">
          <span className={cn('px-2.5 py-1 rounded-lg text-xs font-bold border', typeConfig.bgColor, typeConfig.color, typeConfig.borderColor)}>
            {typeConfig.label}
          </span>

          <div className="flex items-center gap-1.5 text-sm text-mtu-navy-600 dark:text-mtu-gray-400">
            <Users className="w-4 h-4 text-mtu-turquoise-500" aria-hidden="true" />
            <span className="font-medium">{course.studentCount}</span> {t('teacher.studentsLabel')}
          </div>

          <div className="flex items-center gap-1.5 text-sm text-mtu-navy-600 dark:text-mtu-gray-400">
            <BookOpen className="w-4 h-4 text-mtu-navy-400 dark:text-mtu-navy-300" aria-hidden="true" />
            <span className="font-medium">{course.totalSessionCount}</span> {t('teacher.sessionsLabel')}
          </div>

          {course.hasActiveSession && (
            <Badge variant="success" size="sm" className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-mtu-turquoise-400 animate-pulse" />
              {t('teacher.activeSession')}
            </Badge>
          )}

          {course.riskStudentsCount > 0 && (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-mtu-orange-100/80 dark:bg-mtu-orange-500/15 text-mtu-orange-600 dark:text-mtu-orange-400 border border-mtu-orange-200/50 dark:border-mtu-orange-500/25">
              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
              {t('teacher.riskStudents', { count: String(course.riskStudentsCount) })}
            </span>
          )}

          {course.departmentName && (
            <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 ml-auto font-medium">
              {course.departmentName}
            </span>
          )}
        </div>

        {/* Weekly Sessions */}
        {sessionsByDay.length > 0 && (
          <section>
            <h3 className="text-sm font-semibold text-mtu-navy-700 dark:text-mtu-gray-300 mb-3 flex items-center gap-2">
              <div className="p-1 rounded-md bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/20">
                <Calendar className="w-3.5 h-3.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
              </div>
              {t('teacher.weeklySchedule')}
            </h3>
            <div className="space-y-3">
              {sessionsByDay.map(({ dayOfWeek, dayName: name, sessions }) => (
                <div
                  key={dayOfWeek}
                  className="rounded-xl border border-mtu-navy-100/30 dark:border-white/8 overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-mtu-navy-50/40 dark:bg-mtu-navy-800/40 border-b border-mtu-navy-100/20 dark:border-white/5">
                    <span className="text-sm font-bold text-mtu-navy-700 dark:text-white">
                      {name}
                    </span>
                  </div>
                  <div className="divide-y divide-mtu-navy-100/15 dark:divide-white/5">
                    {sessions.map((session, idx) => {
  
                      const typeStyle = sessionTypeColors[session.sessionType] || sessionTypeColors.Theoretical;
                      const TypeIcon = typeStyle.icon;

                      return (
                        <div
                          key={idx}
                          className="px-4 py-3 flex items-center gap-4 flex-wrap hover:bg-mtu-turquoise-50/20 dark:hover:bg-white/3 transition-colors"
                        >
                          <div className="flex items-center gap-1.5 min-w-[120px]">
                            <Clock className="w-4 h-4 text-mtu-turquoise-500" aria-hidden="true" />
                            <span className="text-sm font-semibold text-mtu-navy-800 dark:text-white">
                              {session.startTime} - {session.endTime}
                            </span>
                          </div>

                          <span className={cn('px-2.5 py-0.5 rounded-md text-xs font-semibold border flex items-center gap-1', typeStyle.bg, typeStyle.border)}>
                            <TypeIcon className={cn('w-3 h-3', typeStyle.text)} aria-hidden="true" />
                            <span className={typeStyle.text}>{session.sessionType === 'Practical' ? t('teacher.practical') : t('teacher.theoretical')}</span>
                          </span>

                          <div className="flex items-center gap-1.5 text-sm text-mtu-gray-600 dark:text-mtu-gray-400 ml-auto">
                            <MapPin className="w-3.5 h-3.5 text-mtu-gray-400" aria-hidden="true" />
                            <span>{session.classroomName}</span>
                            {session.buildingName && (
                              <span className="text-mtu-gray-400">· {session.buildingName}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Single Sessions */}
        {singleSessions.length > 0 && (
          <section>
            <h3 className="text-sm font-semibold text-mtu-navy-700 dark:text-mtu-gray-300 mb-3 flex items-center gap-2">
              <div className="p-1 rounded-md bg-mtu-gold-100/80 dark:bg-mtu-gold-500/20">
                <Zap className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" aria-hidden="true" />
              </div>
              {t('teacher.singleSessions')}
            </h3>
            <div className="space-y-2">
              {singleSessions.map((session: SingleSession) => {
  
                const typeStyle = sessionTypeColors[session.sessionType] || sessionTypeColors.Theoretical;
                const TypeIcon = typeStyle.icon;
                const dateStr = session.date || session.startDateTime?.split('T')[0] || '';
                const startTime = session.startTime || session.startDateTime?.split('T')[1]?.slice(0, 5) || '';
                const endTime = session.endTime || session.endDateTime?.split('T')[1]?.slice(0, 5) || '';

                return (
                  <div
                    key={session.id}
                    className={cn(
                      'px-4 py-3 rounded-xl border-l-4 border-mtu-gold-400 flex items-center gap-4 flex-wrap',
                      'bg-mtu-gold-50/30 dark:bg-mtu-gold-500/5',
                      'border border-mtu-gold-200/30 dark:border-mtu-gold-500/15',
                      'border-l-4',
                      session.isPast && 'opacity-60'
                    )}
                  >
                    <div className="flex items-center gap-1.5 min-w-[100px]">
                      <Calendar className="w-4 h-4 text-mtu-gold-500" aria-hidden="true" />
                      <span className="text-sm font-semibold text-mtu-navy-800 dark:text-white">
                        {dateStr}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 min-w-[120px]">
                      <Clock className="w-4 h-4 text-mtu-gold-400" aria-hidden="true" />
                      <span className="text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-300">
                        {startTime} - {endTime}
                      </span>
                    </div>

                    <span className={cn('px-2.5 py-0.5 rounded-md text-xs font-semibold border flex items-center gap-1', typeStyle.bg, typeStyle.border)}>
                      <TypeIcon className={cn('w-3 h-3', typeStyle.text)} aria-hidden="true" />
                      <span className={typeStyle.text}>{session.sessionType === 'Practical' ? t('teacher.practical') : t('teacher.theoretical')}</span>
                    </span>

                    <div className="flex items-center gap-1.5 text-sm text-mtu-gray-600 dark:text-mtu-gray-400 ml-auto">
                      <MapPin className="w-3.5 h-3.5 text-mtu-gray-400" aria-hidden="true" />
                      <span>{session.classroomName}</span>
                    </div>

                    {session.isCurrentlyActive && <Badge variant="success" size="xs">{t('common.active')}</Badge>}
                    {session.isPast && <Badge variant="default" size="xs">{t('exam.completed')}</Badge>}
                    {session.isUpcoming && <Badge variant="info" size="xs">{t('teacher.upcoming')}</Badge>}

                    {session.notes && (
                      <div className="w-full text-xs text-mtu-gold-600 dark:text-mtu-gold-400/80 mt-1 pl-6 italic">
                        {session.notes}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Empty state */}
        {sessionsByDay.length === 0 && singleSessions.length === 0 && (
          <div className="py-8 text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-mtu-turquoise-100/50 dark:bg-mtu-turquoise-500/10 flex items-center justify-center">
              <Calendar className="w-6 h-6 text-mtu-turquoise-400" aria-hidden="true" />
            </div>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              {t('teacher.noSessionInfo')}
            </p>
          </div>
        )}

        {/* Absence Limits */}
        {(course.theoreticalAbsenceLimit || course.practicalAbsenceLimit) && (
          <section className="pt-4 border-t border-mtu-navy-100/30 dark:border-white/8">
            <h3 className="text-sm font-semibold text-mtu-navy-700 dark:text-mtu-gray-300 mb-3">
              {t('teacher.absenceLimits')}
            </h3>
            <div className="flex gap-3 flex-wrap">
              {course.theoreticalAbsenceLimit && (
                <div className="px-4 py-2.5 rounded-xl bg-mtu-turquoise-50/80 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/60 dark:border-mtu-turquoise-500/20">
                  <span className="text-xs text-mtu-turquoise-600 dark:text-mtu-turquoise-400">{t('teacher.theoreticalLabel')}</span>
                  <span className="ml-1.5 text-sm font-bold text-mtu-turquoise-700 dark:text-mtu-turquoise-300">
                    {course.theoreticalAbsenceLimit}
                  </span>
                </div>
              )}
              {course.practicalAbsenceLimit && (
                <div className="px-4 py-2.5 rounded-xl bg-mtu-orange-50/80 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/60 dark:border-mtu-orange-500/20">
                  <span className="text-xs text-mtu-orange-600 dark:text-mtu-orange-400">{t('teacher.practicalLabel')}</span>
                  <span className="ml-1.5 text-sm font-bold text-mtu-orange-700 dark:text-mtu-orange-300">
                    {course.practicalAbsenceLimit}
                  </span>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </Modal>
  );
}
