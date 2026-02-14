'use client';

import { useMemo } from 'react';
import { Calendar, Clock, Users, BookOpen, Building2, MapPin, Beaker, AlertTriangle } from 'lucide-react';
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
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
    text: 'text-blue-400',
    label: 'Teorik',
    icon: BookOpen,
  },
  Practical: {
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/20',
    text: 'text-purple-400',
    label: 'Uygulama',
    icon: Beaker,
  },
} as const;

export default function CourseSessionsModal({
  course,
  isOpen,
  onClose,
}: Readonly<CourseSessionsModalProps>) {
  // Group session templates by day
  const sessionsByDay = useMemo(() => {
    if (!course?.sessionTemplates?.length) return [];

    const grouped: Record<number, SessionTemplate[]> = {};
    for (const session of course.sessionTemplates) {
      if (!grouped[session.dayOfWeek]) {
        grouped[session.dayOfWeek] = [];
      }
      grouped[session.dayOfWeek].push(session);
    }

    return Object.entries(grouped)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([day, sessions]) => ({
        dayOfWeek: Number(day),
        dayName: dayNames[Number(day)] || '',
        sessions: sessions.sort((a, b) => a.startTime.localeCompare(b.startTime)),
      }));
  }, [course?.sessionTemplates]);

  // Filter single sessions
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
      title={`${course.courseName}`}
      description={course.courseCode}
      size="3xl"
    >
      <div className="space-y-6">
        {/* Course Summary Band */}
        <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-mtu-gray-200 dark:border-mtu-navy-700">
          <Badge variant="default" size="sm" className={typeConfig.bgColor}>
            <span className={typeConfig.color}>{typeConfig.label}</span>
          </Badge>

          <div className="flex items-center gap-1.5 text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
            <Users className="w-4 h-4 text-mtu-turquoise-500" aria-hidden="true" />
            <span>{course.studentCount} öğrenci</span>
          </div>

          <div className="flex items-center gap-1.5 text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
            <BookOpen className="w-4 h-4 text-mtu-turquoise-500" aria-hidden="true" />
            <span>{course.totalSessionCount} oturum</span>
          </div>

          {course.hasActiveSession && (
            <Badge variant="success" size="sm" className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Aktif Oturum
            </Badge>
          )}

          {course.riskStudentsCount > 0 && (
            <Badge variant="warning" size="sm" className="flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
              {course.riskStudentsCount} Riskli
            </Badge>
          )}

          {course.departmentName && (
            <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-500 ml-auto">
              {course.departmentName}
            </span>
          )}
        </div>

        {/* Weekly Sessions */}
        {sessionsByDay.length > 0 && (
          <section>
            <h3 className="text-sm font-semibold text-mtu-navy-700 dark:text-mtu-gray-300 mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-mtu-turquoise-500" aria-hidden="true" />
              Haftalık Program
            </h3>
            <div className="space-y-3">
              {sessionsByDay.map(({ dayOfWeek, dayName: name, sessions }) => (
                <div
                  key={dayOfWeek}
                  className="rounded-xl border border-mtu-gray-200 dark:border-mtu-navy-700 overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-mtu-gray-50 dark:bg-mtu-navy-800/50 border-b border-mtu-gray-200 dark:border-mtu-navy-700">
                    <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">
                      {name}
                    </span>
                  </div>
                  <div className="divide-y divide-mtu-gray-100 dark:divide-mtu-navy-800">
                    {sessions.map((session, idx) => {
                      const typeStyle = sessionTypeColors[session.sessionType] || sessionTypeColors.Theoretical;
                      const TypeIcon = typeStyle.icon;

                      return (
                        <div
                          key={idx}
                          className="px-4 py-3 flex items-center gap-4 flex-wrap"
                        >
                          {/* Time */}
                          <div className="flex items-center gap-1.5 min-w-[120px]">
                            <Clock className="w-4 h-4 text-mtu-gray-400 dark:text-mtu-gray-500" aria-hidden="true" />
                            <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">
                              {session.startTime} - {session.endTime}
                            </span>
                          </div>

                          {/* Session Type */}
                          <Badge variant="default" size="xs" className={cn(typeStyle.bg, 'flex items-center gap-1')}>
                            <TypeIcon className={cn('w-3 h-3', typeStyle.text)} aria-hidden="true" />
                            <span className={typeStyle.text}>{typeStyle.label}</span>
                          </Badge>

                          {/* Classroom + Building */}
                          <div className="flex items-center gap-1.5 text-sm text-mtu-gray-600 dark:text-mtu-gray-400 ml-auto">
                            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{session.classroomName}</span>
                            {session.buildingName && (
                              <>
                                <Building2 className="w-3.5 h-3.5 ml-1" aria-hidden="true" />
                                <span className="text-mtu-gray-500 dark:text-mtu-gray-500">{session.buildingName}</span>
                              </>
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
              <Calendar className="w-4 h-4 text-amber-500" aria-hidden="true" />
              Tek Seferlik Oturumlar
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
                      'px-4 py-3 rounded-xl border flex items-center gap-4 flex-wrap',
                      'border-mtu-gray-200 dark:border-mtu-navy-700',
                      session.isPast && 'opacity-60'
                    )}
                  >
                    {/* Date */}
                    <div className="flex items-center gap-1.5 min-w-[100px]">
                      <Calendar className="w-4 h-4 text-amber-500" aria-hidden="true" />
                      <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">
                        {dateStr}
                      </span>
                    </div>

                    {/* Time */}
                    <div className="flex items-center gap-1.5 min-w-[120px]">
                      <Clock className="w-4 h-4 text-mtu-gray-400 dark:text-mtu-gray-500" aria-hidden="true" />
                      <span className="text-sm text-mtu-navy-900 dark:text-white">
                        {startTime} - {endTime}
                      </span>
                    </div>

                    {/* Session Type */}
                    <Badge variant="default" size="xs" className={cn(typeStyle.bg, 'flex items-center gap-1')}>
                      <TypeIcon className={cn('w-3 h-3', typeStyle.text)} aria-hidden="true" />
                      <span className={typeStyle.text}>{typeStyle.label}</span>
                    </Badge>

                    {/* Classroom */}
                    <div className="flex items-center gap-1.5 text-sm text-mtu-gray-600 dark:text-mtu-gray-400 ml-auto">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{session.classroomName}</span>
                    </div>

                    {/* Status badges */}
                    {session.isCurrentlyActive && (
                      <Badge variant="success" size="xs">Aktif</Badge>
                    )}
                    {session.isPast && (
                      <Badge variant="default" size="xs">Tamamlandı</Badge>
                    )}
                    {session.isUpcoming && (
                      <Badge variant="info" size="xs">Yaklaşan</Badge>
                    )}

                    {/* Notes */}
                    {session.notes && (
                      <div className="w-full text-xs text-mtu-gray-500 dark:text-mtu-gray-500 mt-1 pl-6">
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
            <Calendar className="w-10 h-10 mx-auto mb-3 text-mtu-gray-300 dark:text-mtu-gray-600" aria-hidden="true" />
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              Bu derse ait oturum bilgisi bulunmuyor.
            </p>
          </div>
        )}

        {/* Absence Limits */}
        {(course.theoreticalAbsenceLimit || course.practicalAbsenceLimit) && (
          <section className="pt-4 border-t border-mtu-gray-200 dark:border-mtu-navy-700">
            <h3 className="text-sm font-semibold text-mtu-navy-700 dark:text-mtu-gray-300 mb-3">
              Devamsızlık Limitleri
            </h3>
            <div className="flex gap-3 flex-wrap">
              {course.theoreticalAbsenceLimit && (
                <div className="px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20">
                  <span className="text-xs text-blue-600 dark:text-blue-400">Teorik:</span>
                  <span className="ml-1 text-sm font-semibold text-blue-700 dark:text-blue-300">
                    {course.theoreticalAbsenceLimit}
                  </span>
                </div>
              )}
              {course.practicalAbsenceLimit && (
                <div className="px-3 py-2 rounded-lg bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20">
                  <span className="text-xs text-purple-600 dark:text-purple-400">Uygulama:</span>
                  <span className="ml-1 text-sm font-semibold text-purple-700 dark:text-purple-300">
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
