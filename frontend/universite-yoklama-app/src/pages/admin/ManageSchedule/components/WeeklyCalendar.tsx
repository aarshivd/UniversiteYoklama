'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useMemo } from 'react';
import { Calendar } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { addDays, format } from 'date-fns';
import CalendarCell from './CalendarCell';
import type { CalendarSession } from '../types';
import { DAYS_OF_WEEK, TIME_SLOTS } from '../types';
import { getCurrentDateFnsLocale } from '@/utils/date';

interface WeeklyCalendarProps {
  sessions: CalendarSession[];
  onSessionClick: (session: CalendarSession) => void;
  onCellClick?: (dayOfWeek: number, hour: number) => void;
  weekStartDate?: Date;
}

export default function WeeklyCalendar({
  sessions,
  onSessionClick,
  onCellClick,
  weekStartDate,
}: WeeklyCalendarProps) {
  const { t } = useTranslation();
  // Group sessions by day and hour
  const sessionGrid = useMemo(() => {
  
    const grid: Map<string, CalendarSession[]> = new Map();

    sessions.forEach((session) => {
  
      const startHour = Number.parseInt(session.startTime.split(':')[0] ?? '0', 10);
      const key = `${session.dayOfWeek}-${startHour}`;

      if (!grid.has(key)) {
        grid.set(key, []);
      }
      grid.get(key)!.push(session);
    });

    return grid;
  }, [sessions]);

  const getSessionsForCell = (dayOfWeek: number, hour: number) => {
  
    return sessionGrid.get(`${dayOfWeek}-${hour}`) || [];
  };

  // Calculate date for each day header
  // weekStartDate is Monday (dayOfWeek=1)
  // DAYS_OF_WEEK order: Pzt(1), Sal(2), ..., Cmt(6), Paz(0)
  const getDayDate = (dayValue: number): string => {
  
    if (!weekStartDate) return '';
    // dayValue: 0=Pazar, 1=Pazartesi, ..., 6=Cumartesi
    // weekStartDate is Monday, so offset: Pzt=0, Sal=1, Çar=2, Per=3, Cum=4, Cmt=5, Paz=6
    const offset = dayValue === 0 ? 6 : dayValue - 1;
    const date = addDays(weekStartDate, offset);
    return format(date, 'dd.MM', { locale: getCurrentDateFnsLocale() });
  };

  return (
    <GlassCard variant="colored" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-mtu-navy-100/30 dark:border-white/10 flex items-center gap-3">
        <Calendar className="w-5 h-5 text-mtu-turquoise-400" />
        <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">Haftalık Program</h3>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          {/* Days Header */}
          <div className="grid grid-cols-8 border-b border-mtu-navy-100/30 dark:border-white/10">
            <div className="p-3 border-r border-mtu-navy-100/20 dark:border-white/10">
              <span className="text-xs text-mtu-gray-500">Saat</span>
            </div>
            {DAYS_OF_WEEK.slice(0, 7).map((day) => {
  
              const dateStr = getDayDate(day.value);
              return (
                <div
                  key={day.value}
                  className="p-3 text-center border-r border-mtu-navy-100/20 dark:border-white/10 last:border-r-0"
                >
                  <span className="text-sm font-medium text-mtu-navy-800 dark:text-white">
                    {day.shortLabel}
                    {dateStr && <span className="ml-1 text-mtu-gray-500 dark:text-mtu-gray-400 font-normal">{dateStr}</span>}
                  </span>
                  <p className="text-xs text-mtu-gray-500 hidden sm:block">{day.label}</p>
                </div>
              );
            })}
          </div>

          {/* Time Slots */}
          {TIME_SLOTS.map((slot) => (
            <div key={slot.hour} className="grid grid-cols-8">
              {/* Time Label */}
              <div className="p-2 border-r border-b border-mtu-navy-100/20 dark:border-white/10 flex items-center justify-center">
                <span className="text-xs text-mtu-gray-400 font-mono">{slot.label}</span>
              </div>

              {/* Day Cells */}
              {DAYS_OF_WEEK.slice(0, 7).map((day) => (
                <div
                  key={`${day.value}-${slot.hour}`}
                  onClick={() => onCellClick?.(day.value, slot.hour)}
                  className={onCellClick ? 'cursor-pointer hover:bg-mtu-navy-50/40 dark:hover:bg-white/5' : ''}
                >
                  <CalendarCell
                    sessions={getSessionsForCell(day.value, slot.hour)}
                    onSessionClick={onSessionClick}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="p-4 border-t border-mtu-navy-100/30 dark:border-white/10 flex items-center gap-6 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-turquoise-400 dark:bg-mtu-turquoise-500/60 ring-2 ring-mtu-turquoise-200 dark:ring-mtu-turquoise-500/20" />
          <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">{t('attendance.theoretical')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-orange-400 dark:bg-mtu-orange-500/60 ring-2 ring-mtu-orange-200 dark:ring-mtu-orange-500/20" />
          <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">Uygulama</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-navy-500 dark:bg-mtu-navy-400/70 ring-2 ring-mtu-navy-300 dark:ring-mtu-navy-500/30" />
          <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">Düzenlenmiş</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-orange-500 dark:bg-mtu-orange-500/70 ring-2 ring-mtu-orange-200 dark:ring-mtu-orange-500/30" />
          <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">{t('common.cancel')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-gold-500 dark:bg-mtu-gold-400/60 ring-2 ring-mtu-gold-200 dark:ring-mtu-gold-400/20" />
          <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">Tek Seferlik</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-400 dark:bg-red-500/60 ring-2 ring-red-200 dark:ring-red-500/20" />
          <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">Sınav</span>
        </div>
        <div className="ml-auto text-xs text-mtu-gray-500">
          {sessions.length} oturum gösteriliyor
        </div>
      </div>
    </GlassCard>
  );
}
