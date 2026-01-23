'use client';

import { motion } from 'framer-motion';
import { Clock, MapPin } from 'lucide-react';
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

        return (
          <motion.div
            key={session.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => onSessionClick(session)}
            className={`
              p-2 rounded-lg cursor-pointer transition-all
              ${colors.bg} ${colors.border} border
              hover:scale-105 hover:shadow-lg
              ${index > 0 ? 'mt-1' : ''}
            `}
          >
            <div className="flex items-start justify-between gap-1">
              <div className="min-w-0">
                <p className={`text-xs font-medium truncate ${colors.text}`}>
                  {session.courseCode}
                </p>
                <p className="text-xs text-white/80 truncate">{session.courseName}</p>
                <span className="text-[9px] text-mtu-gray-500">
                  {SESSION_TYPE_LABELS[session.sessionType]}
                </span>
              </div>
            </div>

            <div className="mt-1 flex items-center gap-2 text-[10px] text-mtu-gray-400">
              <span className="flex items-center gap-0.5">
                <Clock className="w-2.5 h-2.5" />
                {session.startTime.slice(0, 5)}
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
