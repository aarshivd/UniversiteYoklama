'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { Calendar, Clock, MapPin, ChevronDown, AlertCircle, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import type { ExcusableAttendance } from '../types';

interface SessionSelectorProps {
  sessions: ExcusableAttendance[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  isLoading?: boolean;
  error?: string | null;
  disabled?: boolean;
}

export default function SessionSelector({
  sessions,
  selectedId,
  onSelect,
  isLoading,
  error,
  disabled,
}: SessionSelectorProps) {
  const selectedSession = sessions.find(s => s.attendanceRecordId === selectedId);

  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="h-12 bg-white/10 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
        <AlertCircle className="w-4 h-4" />
        {error}
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
        <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-3">
          <CheckCircle className="w-6 h-6 text-emerald-400" />
        </div>
        <p className="text-sm font-medium text-emerald-400">
          Mazeret bildirebileceğiniz devamsızlık bulunmuyor
        </p>
        <p className="text-xs text-mtu-gray-400 mt-1">
          Tüm devamsızlıklarınız için mazeret bildirilmiş veya süre dolmuş
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-mtu-gray-300">
        Devamsızlık Seçin <span className="text-red-400">*</span>
      </label>

      <div className="space-y-2">
        {sessions.map((session) => {
          const isSelected = session.attendanceRecordId === selectedId;
          const sessionDate = new Date(session.sessionDate);
          const deadlineDate = new Date(session.excuseDeadline);
          const isUrgent = session.remainingDays <= 2;

          return (
            <motion.button
              key={session.attendanceRecordId}
              type="button"
              onClick={() => !disabled && onSelect(session.attendanceRecordId)}
              disabled={disabled}
              whileHover={{ scale: disabled ? 1 : 1.01 }}
              whileTap={{ scale: disabled ? 1 : 0.99 }}
              className={`
                w-full p-4 rounded-xl text-left transition-all duration-200
                ${isSelected
                  ? 'bg-mtu-turquoise-500/20 border-2 border-mtu-turquoise-500/50 ring-1 ring-mtu-turquoise-500/20'
                  : 'bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  {/* Course Info */}
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" size="xs">
                      {session.courseCode}
                    </Badge>
                    <Badge variant="soft" size="xs">
                      {session.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                    </Badge>
                    {isUrgent && (
                      <Badge variant="error" size="xs" className="animate-pulse">
                        Acil! {session.remainingDays} gün kaldı
                      </Badge>
                    )}
                  </div>

                  {/* Course Name */}
                  <h4 className="text-sm font-semibold text-white truncate mb-2">
                    {session.courseName}
                  </h4>

                  {/* Session Details */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-mtu-gray-400">
                      <Calendar className="w-3.5 h-3.5" />
                      {format(sessionDate, 'd MMMM yyyy, EEEE', { locale: tr })}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-mtu-gray-400">
                      <Clock className="w-3.5 h-3.5" />
                      {session.sessionStartTime?.slice(0, 5)} - {session.sessionEndTime?.slice(0, 5)}
                    </div>
                    {session.classroomName && (
                      <div className="flex items-center gap-2 text-xs text-mtu-gray-400">
                        <MapPin className="w-3.5 h-3.5" />
                        {session.buildingName} - {session.classroomName}
                      </div>
                    )}
                  </div>

                  {/* Deadline */}
                  <div className={`mt-2 text-xs ${isUrgent ? 'text-amber-400' : 'text-mtu-gray-500'}`}>
                    Son başvuru: {format(deadlineDate, 'd MMMM yyyy', { locale: tr })}
                  </div>
                </div>

                {/* Selection Indicator */}
                <div className={`
                  w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0
                  ${isSelected
                    ? 'border-mtu-turquoise-400 bg-mtu-turquoise-500'
                    : 'border-mtu-gray-500 bg-transparent'
                  }
                `}>
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="w-2 h-2 rounded-full bg-white"
                    />
                  )}
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {selectedSession && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-mtu-turquoise-400 flex items-center gap-1"
        >
          <CheckCircle className="w-3 h-3" />
          Seçilen oturum: {selectedSession.courseName} - {format(new Date(selectedSession.sessionDate), 'd MMMM', { locale: tr })}
        </motion.div>
      )}
    </div>
  );
}
