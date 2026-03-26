'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useMemo } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import StudentCalendarCell from './StudentCalendarCell';
import type { StudentCalendarSession } from '../types';
import { DAYS_OF_WEEK, TIME_SLOTS } from '../types';
import { getWeekRange } from '@/pages/teacher/MyCourses/types';
import { isWeekExamWeek, type ExamWeekInfo } from '@/utils/examWeek';
import type { Semester } from '@/types/semester.types';

interface StudentWeeklyCalendarProps {
  sessions: StudentCalendarSession[];
  examSessions?: StudentCalendarSession[];
  semester?: Semester | null;
  onSessionClick?: (session: StudentCalendarSession) => void;
  weekOffset?: number;
  onWeekChange?: (offset: number) => void;
}

export default function StudentWeeklyCalendar({
  sessions,
  examSessions = [],
  semester,
  onSessionClick,
  weekOffset = 0,
  onWeekChange,
}: Readonly<StudentWeeklyCalendarProps>) {
  const { t } = useTranslation();
  const weekRange = useMemo(() => getWeekRange(weekOffset), [weekOffset]);

  // Detect if this week is an exam week
  const weekExamInfo = useMemo<ExamWeekInfo>(() => {
  
    return isWeekExamWeek(weekRange.start, weekRange.end, semester);
  }, [weekRange, semester]);

  // During exam weeks: show only exam sessions; otherwise show regular sessions
  const filteredSessions = useMemo(() => {
  
    if (weekExamInfo.isExamWeek) {
      // Show only exam sessions that fall within this week
      return examSessions.filter((session) => {
  
        if (!session.date) return false;
        const sessionDate = new Date(session.date);
        return sessionDate >= weekRange.start && sessionDate <= weekRange.end;
      });
    }
    // Normal week: filter one-time sessions to only show in their specific week
    return sessions.filter((session) => {
  
      if (!session.isOneTime || !session.date) return true;
      const sessionDate = new Date(session.date);
      return sessionDate >= weekRange.start && sessionDate <= weekRange.end;
    });
  }, [sessions, examSessions, weekRange, weekExamInfo]);

  // Group sessions by day and hour
  const sessionGrid = useMemo(() => {
  
    const grid = new Map<string, StudentCalendarSession[]>();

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
    <div className="rounded-xl border border-white/40 dark:border-white/10 bg-white/60 backdrop-blur-xl dark:bg-mtu-navy-800/50 shadow-[0_8px_32px_rgba(38,47,89,0.10)] overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/10 flex items-center gap-3 flex-wrap bg-gradient-to-r from-mtu-turquoise-50/60 via-mtu-turquoise-50/20 to-transparent dark:from-mtu-turquoise-500/10 dark:via-transparent dark:to-transparent">
        <div className="p-2 rounded-xl bg-mtu-turquoise-500/15 border border-mtu-turquoise-400/20">
          <Calendar className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">{t('courses.weeklySchedule')}</h3>

        {/* Week Navigation */}
        {onWeekChange && (
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => onWeekChange(weekOffset - 1)}
              className="p-1.5 rounded-lg bg-white/30 dark:bg-white/5 backdrop-blur-sm border border-white/40 dark:border-white/10 hover:bg-white/50 dark:hover:bg-white/10 text-mtu-navy-500 dark:text-mtu-gray-400 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-300 min-w-[180px] text-center">
              {weekRange.label}
            </span>
            <button
              type="button"
              onClick={() => onWeekChange(weekOffset + 1)}
              className="p-1.5 rounded-lg bg-white/30 dark:bg-white/5 backdrop-blur-sm border border-white/40 dark:border-white/10 hover:bg-white/50 dark:hover:bg-white/10 text-mtu-navy-500 dark:text-mtu-gray-400 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {weekOffset !== 0 && (
              <button
                type="button"
                onClick={() => onWeekChange(0)}
                className="text-xs px-2.5 py-1 rounded-lg bg-mtu-turquoise-500/15 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 hover:bg-mtu-turquoise-500/25 transition-colors font-medium cursor-pointer"
              >
                {t('courses.thisWeek')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Exam Week Banner */}
      {weekExamInfo.isExamWeek && (
        <div className="px-4 py-3 bg-gradient-to-r from-blue-50 to-blue-50/40 dark:from-blue-500/10 dark:to-transparent border-b border-blue-200/50 dark:border-blue-500/20 flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-500/20">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
              {t('exam.examWeek')} — {weekExamInfo.examTypeLabel}
            </span>
            <p className="text-xs text-blue-500 dark:text-blue-400">
              {t('exam.examWeekDesc')}
            </p>
          </div>
        </div>
      )}

      {/* Calendar Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          {/* Days Header */}
          <div className="grid grid-cols-8 border-b border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/10 bg-gradient-to-r from-mtu-turquoise-50/40 via-mtu-navy-50/30 to-mtu-turquoise-50/20 dark:from-mtu-turquoise-500/5 dark:via-mtu-navy-800/30 dark:to-transparent">
            <div className="p-3 border-r border-mtu-navy-100/50 dark:border-white/10">
              <span className="text-xs font-medium text-mtu-navy-500 dark:text-mtu-gray-400">{t('courses.timeHeader')}</span>
            </div>
            {DAYS_OF_WEEK.map((day, index) => (
              <div
                key={day.value}
                className="p-3 text-center border-r border-mtu-navy-100/50 dark:border-white/10 last:border-r-0"
              >
                <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">
                  {day.shortLabel}
                </span>
                <p className="text-xs text-mtu-gray-500 hidden sm:block">
                  {onWeekChange ? weekRange.dayDates[index] : day.label}
                </p>
              </div>
            ))}
          </div>

          {/* Time Slots */}
          {TIME_SLOTS.map((slot) => (
            <div key={slot.hour} className="grid grid-cols-8">
              {/* Time Label */}
              <div className="p-2 border-r border-b border-mtu-gray-100 dark:border-white/5 flex items-center justify-center">
                <span className="text-xs text-mtu-gray-400 font-mono">{slot.label}</span>
              </div>

              {/* Day Cells */}
              {DAYS_OF_WEEK.map((day) => (
                <StudentCalendarCell
                  key={`${day.value}-${slot.hour}`}
                  sessions={getSessionsForCell(day.value, slot.hour)}
                  onSessionClick={onSessionClick}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="p-4 border-t border-mtu-navy-100/50 dark:border-white/10 flex items-center gap-6 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-turquoise-500/60" />
          <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.theoretical')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-orange-500/60" />
          <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.practical')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-gold-500/60" />
          <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.oneTime')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500/60" />
          <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('excuse.exam')}</span>
        </div>
        <div className="ml-auto text-xs text-mtu-gray-500">
          {t('courses.sessionCount', { count: String(filteredSessions.length) })}
        </div>
      </div>
    </div>
  );
}
