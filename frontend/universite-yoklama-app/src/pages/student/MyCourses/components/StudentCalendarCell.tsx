'use client';

import { motion } from 'framer-motion';
import { Clock, MapPin } from 'lucide-react';
import type { StudentCalendarSession } from '../types';
import { SESSION_TYPE_COLORS } from '../types';

interface StudentCalendarCellProps {
  sessions: StudentCalendarSession[];
  onSessionClick?: (session: StudentCalendarSession) => void;
}

export default function StudentCalendarCell({ sessions, onSessionClick }: Readonly<StudentCalendarCellProps>) {
  if (sessions.length === 0) {
    return (
      <div className="h-full min-h-[60px] border-r border-b border-mtu-gray-100 dark:border-white/5" />
    );
  }

  return (
    <div className="h-full min-h-[60px] border-r border-b border-mtu-gray-100 dark:border-white/5 p-1">
      {sessions.map((session, index) => {
        const colors = (SESSION_TYPE_COLORS[session.sessionType] || SESSION_TYPE_COLORS.Theoretical)!;

        return (
          <motion.div
            key={session.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            onClick={(e) => {
              e.stopPropagation();
              onSessionClick?.(session);
            }}
            className={`
              p-2 rounded-lg transition-all border
              ${colors.bg} ${colors.border}
              ${onSessionClick ? 'cursor-pointer hover:scale-105 hover:shadow-lg' : ''}
              ${index > 0 ? 'mt-1' : ''}
            `}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <p className={`text-xs font-medium truncate ${colors.text}`}>
                  {session.courseCode}
                </p>
                {session.isExam && session.examTypeLabel && (
                  <span className="shrink-0 px-1 py-0.5 text-[8px] font-semibold rounded bg-red-500/20 text-red-600 dark:text-red-300 leading-none">
                    {session.examTypeLabel}
                  </span>
                )}
                {session.isOneTime && !session.isExam && (
                  <span className="shrink-0 px-1 py-0.5 text-[8px] font-semibold rounded bg-mtu-gold-500/30 text-mtu-gold-600 dark:text-mtu-gold-300 leading-none">
                    1x
                  </span>
                )}
              </div>
              <p className="text-xs truncate text-mtu-navy-900 dark:text-white/80">{session.courseName}</p>
              <span className="text-[9px] text-mtu-gray-500">
                {session.teacherName}
              </span>
            </div>

            <div className="mt-1 flex items-center gap-2 text-[10px] text-mtu-gray-400">
              <span className="flex items-center gap-0.5">
                <Clock className="w-2.5 h-2.5" />
                {session.startTime.slice(0, 5)} - {session.endTime.slice(0, 5)}
              </span>
              <span className="flex items-center gap-0.5 truncate">
                <MapPin className="w-2.5 h-2.5" />
                {session.classroomName}
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

