'use client';


import { useMemo } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, Info, MapPin, Users } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import TeacherCalendarCell from './TeacherCalendarCell';
import type { TeacherCalendarSession } from '../types';
import { DAYS_OF_WEEK, TIME_SLOTS, getWeekRange, SESSION_TYPE_COLORS } from '../types';
import { isWeekExamWeek, type ExamWeekInfo } from '@/utils/examWeek';
import type { Semester } from '@/types/semester.types';
import { useTranslation } from '@/hooks/useTranslation';

interface TeacherWeeklyCalendarProps {
  sessions: TeacherCalendarSession[];
  examSessions?: TeacherCalendarSession[];
  semester?: Semester | null;
  onSessionClick?: (session: TeacherCalendarSession) => void;
  weekOffset?: number;
  onWeekChange?: (offset: number) => void;
}

export default function TeacherWeeklyCalendar({
  sessions,
  examSessions = [],
  semester,
  onSessionClick,
  weekOffset = 0,
  onWeekChange,
}: Readonly<TeacherWeeklyCalendarProps>) {
  const { t } = useTranslation();
  const weekRange = useMemo(() => getWeekRange(weekOffset), [weekOffset]);

  const weekExamInfo = useMemo<ExamWeekInfo>(() => {
  
    return isWeekExamWeek(weekRange.start, weekRange.end, semester);
  }, [weekRange, semester]);

  const filteredSessions = useMemo(() => {
  
    if (weekExamInfo.isExamWeek) {
      return examSessions.filter((session) => {
  
        if (!session.date) return false;
        const sessionDate = new Date(session.date);
        return sessionDate >= weekRange.start && sessionDate <= weekRange.end;
      });
    }
    return sessions.filter((session) => {
  
      if (!session.isOneTime || !session.date) return true;
      const sessionDate = new Date(session.date);
      return sessionDate >= weekRange.start && sessionDate <= weekRange.end;
    });
  }, [sessions, examSessions, weekRange, weekExamInfo]);

  const sessionGrid = useMemo(() => {
  
    const grid = new Map<string, TeacherCalendarSession[]>();

    filteredSessions.forEach((session) => {
  
      const startHour = Number.parseInt(session.startTime.split(':')[0] ?? '0', 10);
      const key = `${session.dayOfWeek}-${startHour}`;

      if (!grid.has(key)) {
        grid.set(key, []);
      }
      grid.get(key)!.push(session);
    });

    return grid;
  }, [filteredSessions]);

  const getSessionsForCell = (dayOfWeek: number, hour: number) => {
  
    return sessionGrid.get(`${dayOfWeek}-${hour}`) || [];
  };

  return (
    <div className="rounded-2xl overflow-hidden bg-white/70 dark:bg-mtu-navy-800/50 backdrop-blur-lg border border-mtu-navy-200/30 dark:border-white/10 shadow-[0_8px_32px_rgba(38,47,89,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
      {}
      <div className="px-5 py-4 border-b border-mtu-navy-100/30 dark:border-white/8 flex items-center justify-between bg-mtu-navy-50/30 dark:bg-mtu-navy-800/30 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-gradient-to-br from-mtu-turquoise-500 to-mtu-turquoise-600 text-white shadow-sm">
            <Calendar className="w-4 h-4" />
          </div>
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">{t('teacher.weeklySchedule')}</h3>
        </div>

        {}
        {onWeekChange && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onWeekChange(weekOffset - 1)}
              className="p-1.5 rounded-lg hover:bg-mtu-navy-100/50 dark:hover:bg-white/10 text-mtu-navy-500 dark:text-mtu-gray-400 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-300 min-w-[180px] text-center">
              {weekRange.label}
            </span>
            <button
              type="button"
              onClick={() => onWeekChange(weekOffset + 1)}
              className="p-1.5 rounded-lg hover:bg-mtu-navy-100/50 dark:hover:bg-white/10 text-mtu-navy-500 dark:text-mtu-gray-400 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {weekOffset !== 0 && (
              <button
                type="button"
                onClick={() => onWeekChange(0)}
                className="text-xs px-2.5 py-1 rounded-lg bg-mtu-turquoise-500/15 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 hover:bg-mtu-turquoise-500/25 transition-colors font-medium cursor-pointer"
              >
                {t('teacher.thisWeek')}
              </button>
            )}
          </div>
        )}

        <Badge variant="info" size="sm">{t('attendance.sessionCount', { count: String(filteredSessions.length) })}</Badge>
      </div>

      {}
      {weekExamInfo.isExamWeek && (
        <div className="px-5 py-3 bg-gradient-to-r from-blue-50 to-blue-50/40 dark:from-blue-500/10 dark:to-transparent border-b border-blue-200/50 dark:border-blue-500/20 flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-500/20">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
              {t('teacher.examWeekBanner', { examTypeLabel: weekExamInfo.examTypeLabel ?? '' })}
            </span>
            <p className="text-xs text-blue-500 dark:text-blue-400">
              {t('teacher.examWeekCalendarNote')}
            </p>
          </div>
        </div>
      )}

      {}
      <div className="hidden lg:block overflow-x-auto">
        <div className="min-w-[800px]">
          {}
          <div className="grid grid-cols-8 border-b border-mtu-navy-100/30 dark:border-white/8 bg-mtu-navy-50/20 dark:bg-white/3">
            <div className="p-3 border-r border-mtu-navy-100/20 dark:border-white/5">
              <span className="text-xs font-medium text-mtu-navy-400 dark:text-mtu-gray-500 uppercase tracking-wider">{t('teacher.hourLabel')}</span>
            </div>
            {DAYS_OF_WEEK.map((day, index) => (
              <div
                key={day.value}
                className="p-3 text-center border-r border-mtu-navy-100/20 dark:border-white/5 last:border-r-0"
              >
                <span className="text-sm font-bold text-mtu-navy-700 dark:text-white">
                  {day.shortLabel}
                </span>
                <p className="text-[10px] text-mtu-gray-400 dark:text-mtu-gray-500 hidden sm:block">
                  {onWeekChange ? weekRange.dayDates[index] : day.label}
                </p>
              </div>
            ))}
          </div>

          {}
          {TIME_SLOTS.map((slot) => (
            <div key={slot.hour} className="grid grid-cols-8">
              <div className="p-2 border-r border-b border-mtu-navy-100/15 dark:border-white/5 flex items-center justify-center bg-mtu-navy-50/10 dark:bg-transparent">
                <span className="text-xs text-mtu-navy-400 dark:text-mtu-gray-500 font-mono font-medium">{slot.label}</span>
              </div>
              {DAYS_OF_WEEK.map((day) => (
                <TeacherCalendarCell
                  key={`${day.value}-${slot.hour}`}
                  sessions={getSessionsForCell(day.value, slot.hour)}
                  onSessionClick={onSessionClick}
                  studentsLabel={t('teacher.studentsLabel')}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {}
      <div className="lg:hidden divide-y divide-mtu-navy-100/30 dark:divide-white/8">
        {DAYS_OF_WEEK.map((day, index) => {
          const daySessions = filteredSessions
            .filter((s) => s.dayOfWeek === day.value)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          if (daySessions.length === 0) return null;
          return (
            <div key={day.value} className="p-4">
              <div className="flex items-baseline justify-between mb-3">
                <h4 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                  {day.label}
                </h4>
                <span className="text-xs text-mtu-gray-400 dark:text-mtu-gray-500">
                  {onWeekChange ? weekRange.dayDates[index] : ''}
                </span>
              </div>
              <div className="space-y-2">
                {daySessions.map((session) => {
                  const colorKey = session.isExam ? 'Exam' : (session.sessionType === 'Practical' ? 'Practical' : 'Theoretical');
                  const colors = SESSION_TYPE_COLORS[colorKey] ?? SESSION_TYPE_COLORS.Theoretical!;
                  return (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => onSessionClick?.(session)}
                      className={`w-full text-left p-3 rounded-xl border ${colors.bg} ${colors.border} hover:scale-[0.99] active:scale-[0.98] transition-transform`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                            <span className={`text-[11px] font-bold ${colors.text}`}>
                              {session.courseCode}
                            </span>
                            {session.isExam && session.examTypeLabel && (
                              <Badge variant="error" size="xs">{session.examTypeLabel}</Badge>
                            )}
                          </div>
                          <p className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">
                            {session.courseName}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap text-xs text-mtu-gray-600 dark:text-mtu-gray-300">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {session.startTime.slice(0, 5)} - {session.endTime.slice(0, 5)}
                        </span>
                        {session.classroomName && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {session.classroomName}
                          </span>
                        )}
                        {session.studentCount > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {session.studentCount}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {filteredSessions.length === 0 && (
          <div className="p-8 text-center text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('teacher.noScheduleDesc')}
          </div>
        )}
      </div>

      {}
      <div className="px-5 py-3.5 border-t border-mtu-navy-100/30 dark:border-white/8 flex items-center gap-5 flex-wrap bg-mtu-navy-50/20 dark:bg-white/3">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-turquoise-400 shadow-[0_0_6px_rgba(18,167,205,0.4)]" />
          <span className="text-xs font-medium text-mtu-turquoise-700 dark:text-mtu-turquoise-400">{t('teacher.theoretical')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-orange-400 shadow-[0_0_6px_rgba(239,127,26,0.4)]" />
          <span className="text-xs font-medium text-mtu-orange-700 dark:text-mtu-orange-400">{t('teacher.practical')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-gold-400 shadow-[0_0_6px_rgba(185,156,113,0.4)]" />
          <span className="text-xs font-medium text-mtu-gold-700 dark:text-mtu-gold-400">{t('teacher.oneTime')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-400 shadow-[0_0_6px_rgba(239,68,68,0.4)]" />
          <span className="text-xs font-medium text-red-700 dark:text-red-400">{t('teacher.examLabel')}</span>
        </div>
      </div>
    </div>
  );
}

