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
      <div className="h-full min-h-[60px] border-r border-b border-white/5" />
    );
  }

  return (
    <div className="h-full min-h-[60px] border-r border-b border-white/5 p-1">
      {sessions.map((session, index) => {
        const colors = SESSION_TYPE_COLORS[session.sessionType];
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
                ? 'bg-red-500/10 border-red-500/30'
                : `${colors.bg} ${colors.border}`
              }
              hover:scale-105 hover:shadow-lg
              ${index > 0 ? 'mt-1' : ''}
            `}
          >
            <div className="flex items-start justify-between gap-1">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <p className={`text-xs font-medium truncate ${isCancelled ? 'line-through text-red-400/70' : colors.text}`}>
                    {session.courseCode}
                  </p>
                  {isCancelled && (
                    <span className="shrink-0 px-1 py-0.5 text-[8px] font-semibold rounded bg-red-500/30 text-red-300 leading-none flex items-center gap-0.5">
                      <Ban className="w-2 h-2" />
                      İPTAL
                    </span>
                  )}
                  {session.isOneTime && (
                    <span className="shrink-0 px-1 py-0.5 text-[8px] font-semibold rounded bg-amber-500/30 text-amber-300 leading-none">
                      1x
                    </span>
                  )}
                  {session.hasOverride && !isCancelled && (
                    <span className="shrink-0 px-1 py-0.5 text-[8px] font-semibold rounded bg-purple-500/30 text-purple-300 leading-none flex items-center gap-0.5">
                      <Pencil className="w-2 h-2" />
                    </span>
                  )}
                </div>
                <p className={`text-xs truncate ${isCancelled ? 'line-through text-white/40' : 'text-white/80'}`}>{session.courseName}</p>
                <span className="text-[9px] text-mtu-gray-500">
                  {session.teacherName || SESSION_TYPE_LABELS[session.sessionType]}
                </span>
              </div>
            </div>

            <div className={`mt-1 flex items-center gap-2 text-[10px] ${isCancelled ? 'text-mtu-gray-600' : 'text-mtu-gray-400'}`}>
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
