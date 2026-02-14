'use client';

import { useMemo } from 'react';
import { Calendar } from 'lucide-react';
import StudentCalendarCell from './StudentCalendarCell';
import type { StudentCalendarSession } from '../types';
import { DAYS_OF_WEEK, TIME_SLOTS } from '../types';

interface StudentWeeklyCalendarProps {
  sessions: StudentCalendarSession[];
  onSessionClick?: (session: StudentCalendarSession) => void;
}

export default function StudentWeeklyCalendar({
  sessions,
  onSessionClick,
}: Readonly<StudentWeeklyCalendarProps>) {
  // Group sessions by day and hour
  const sessionGrid = useMemo(() => {
    const grid = new Map<string, StudentCalendarSession[]>();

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

  return (
    <div className="rounded-xl border border-mtu-gray-200 dark:border-mtu-navy-700 bg-white dark:bg-mtu-navy-900 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-mtu-gray-200 dark:border-mtu-navy-700 flex items-center gap-3">
        <Calendar className="w-5 h-5 text-mtu-turquoise-500" />
        <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">Haftal\u0131k Program</h3>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          {/* Days Header */}
          <div className="grid grid-cols-8 border-b border-mtu-gray-200 dark:border-mtu-navy-700">
            <div className="p-3 border-r border-mtu-gray-200 dark:border-mtu-navy-700">
              <span className="text-xs text-mtu-gray-500">Saat</span>
            </div>
            {DAYS_OF_WEEK.map((day) => (
              <div
                key={day.value}
                className="p-3 text-center border-r border-mtu-gray-200 dark:border-mtu-navy-700 last:border-r-0"
              >
                <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">
                  {day.shortLabel}
                </span>
                <p className="text-xs text-mtu-gray-500 hidden sm:block">{day.label}</p>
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
      <div className="p-4 border-t border-mtu-gray-200 dark:border-mtu-navy-700 flex items-center gap-6 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500/50" />
          <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Teorik</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-orange-500/50" />
          <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Uygulama</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-amber-500/50" />
          <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Tek Seferlik</span>
        </div>
        <div className="ml-auto text-xs text-mtu-gray-500">
          {sessions.length} oturum
        </div>
      </div>
    </div>
  );
}
