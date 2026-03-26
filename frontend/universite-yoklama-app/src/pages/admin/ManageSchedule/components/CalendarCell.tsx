'use client';

import { motion } from 'framer-motion';
import { Clock, MapPin, Pencil, Ban } from 'lucide-react';
import type { CalendarSession } from '../types';
import { SESSION_TYPE_COLORS, SESSION_TYPE_LABELS } from '../types';

interface CalendarCellProps {
  sessions: CalendarSession[];
  onSessionClick: (session: CalendarSession) => void;
}

export default function CalendarCell({ sessions, onSessionClick }: CalendarCellProps) {
  if (sessions.length === 0) {
    return (
      <div className="h-full min-h-[60px] border-r border-b border-mtu-navy-100/15 dark:border-white/5" />
    );
  }

  return (
    <div className="h-full min-h-[60px] border-r border-b border-mtu-navy-100/15 dark:border-white/5 p-1">
      {sessions.map((session, index) => {
        const colors = (session.isExam
          ? SESSION_TYPE_COLORS.Exam
          : SESSION_TYPE_COLORS[session.sessionType])!;
        const isCancelled = !!session.isCancelled;

        return (
          <motion.div
            key={session.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: isCancelled ? 0.4 : 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            onClick={(e) => {
              e.stopPropagation();
              onSessionClick(session);
            }}
            className={`
              p-2 rounded-lg cursor-pointer transition-all border
              ${isCancelled
                ? 'bg-mtu-orange-100 dark:bg-mtu-orange-500/10 border-mtu-orange-300 dark:border-mtu-orange-500/30'
                : `${colors.bg} ${colors.border}`
              }
              hover:scale-105 hover:shadow-lg
              ${index > 0 ? 'mt-1' : ''}
            `}
          >
            <div className="flex items-start justify-between gap-1">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <p className={`text-xs font-medium truncate ${isCancelled ? 'line-through text-mtu-orange-600/70 dark:text-mtu-orange-400/70' : colors.text}`}>
                    {session.courseCode}
                  </p>
                  {isCancelled && (
                    <span className="shrink-0 px-1 py-0.5 text-[8px] font-semibold rounded bg-mtu-orange-200 dark:bg-mtu-orange-500/40 text-mtu-orange-800 dark:text-mtu-orange-200 border border-mtu-orange-400 dark:border-mtu-orange-500/50 leading-none flex items-center gap-0.5">
                      <Ban className="w-2 h-2" />
                      İPTAL
                    </span>
                  )}
                  {session.isExam && (
                    <span className="shrink-0 px-1 py-0.5 text-[8px] font-semibold rounded bg-red-200 dark:bg-red-500/40 text-red-800 dark:text-red-200 border border-red-400 dark:border-red-500/50 leading-none">
                      {session.examTypeName}
                    </span>
                  )}
                  {session.isOneTime && !session.isExam && (
                    <span className="shrink-0 px-1 py-0.5 text-[8px] font-semibold rounded bg-mtu-gold-200 dark:bg-mtu-gold-500/40 text-mtu-gold-900 dark:text-mtu-gold-200 border border-mtu-gold-400 dark:border-mtu-gold-500/50 leading-none">
                      1x
                    </span>
                  )}
                  {session.hasOverride && !isCancelled && (
                    <span className="shrink-0 px-1 py-0.5 text-[8px] font-semibold rounded bg-mtu-navy-200 dark:bg-mtu-navy-500/40 text-mtu-navy-900 dark:text-mtu-navy-200 border border-mtu-navy-400 dark:border-mtu-navy-500/50 leading-none flex items-center gap-0.5">
                      <Pencil className="w-2 h-2" />
                    </span>
                  )}
                </div>
                <p className={`text-xs truncate ${isCancelled ? 'line-through text-mtu-navy-400 dark:text-white/40' : 'text-mtu-navy-800 dark:text-white/80'}`}>{session.courseName}</p>
                <span className="text-[9px] text-mtu-gray-500">
                  {session.isExam
                    ? `${session.examTypeName} Sınavı`
                    : (session.teacherName || SESSION_TYPE_LABELS[session.sessionType])}
                </span>
              </div>
            </div>

            <div className={`mt-1 flex items-center gap-2 text-[10px] ${isCancelled ? 'text-mtu-gray-500 dark:text-mtu-gray-600' : 'text-mtu-gray-500 dark:text-mtu-gray-400'}`}>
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
