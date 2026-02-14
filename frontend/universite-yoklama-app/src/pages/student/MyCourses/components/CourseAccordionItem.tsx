'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Clock, MapPin, Calendar, Zap, BookOpen, User } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import type { SingleSession } from '@/types/course.types';
import type { StudentCourse, CourseScheduleItem } from '../types';

interface CourseAccordionItemProps {
  course: StudentCourse;
  isExpanded: boolean;
  onToggle: () => void;
}

function formatDate(dateStr: string): string {
  const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const date = new Date(dateStr);
  return `${date.getDate()} ${months[date.getMonth()]}`;
}

export default function CourseAccordionItem({ course, isExpanded, onToggle }: Readonly<CourseAccordionItemProps>) {
  // Filter single sessions: only show non-past ones
  const activeSingleSessions = useMemo(() => {
    if (!course.singleSessions?.length) return [];
    return course.singleSessions
      .filter(ss => ss.isActive && !ss.isPast)
      .sort((a, b) => a.startDateTime.localeCompare(b.startDateTime));
  }, [course.singleSessions]);

  const singleSessionCount = activeSingleSessions.length;

  return (
    <div className="rounded-xl border border-mtu-gray-200 dark:border-mtu-navy-700 bg-white dark:bg-mtu-navy-900 overflow-hidden">
      {/* Header - Clickable */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className="w-full px-5 py-4 flex items-center gap-4 text-left hover:bg-mtu-gray-50 dark:hover:bg-mtu-navy-800/50 transition-colors"
      >
        {/* Course Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <Badge variant="outline" size="sm">{course.courseCode}</Badge>
            <span className="text-base font-semibold text-mtu-navy-900 dark:text-white truncate">
              {course.courseName}
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            <span className="flex items-center gap-1">
              <User className="w-3.5 h-3.5" />
              {course.teacherName}
            </span>
          </div>
        </div>

        {/* Right side info */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Single session indicator */}
          {singleSessionCount > 0 && (
            <Badge variant="warning" size="sm" className="flex items-center gap-1">
              <Zap className="w-3 h-3" />
              {singleSessionCount > 1 ? `${singleSessionCount} Ek Oturum` : 'Ek Oturum'}
            </Badge>
          )}

          {/* Session count */}
          <div className="text-center">
            <div className="flex items-center gap-1 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              <BookOpen className="w-3.5 h-3.5" />
              <span>{course.totalSessionCount}</span>
            </div>
          </div>

          {/* Schedule days */}
          {course.scheduleSummary && (
            <span className="text-xs text-mtu-gray-400 dark:text-mtu-gray-500 hidden sm:block">
              {course.scheduleSummary}
            </span>
          )}

          {/* Chevron */}
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            className="text-mtu-gray-400"
          >
            <ChevronDown className="w-5 h-5" />
          </motion.div>
        </div>
      </button>

      {/* Expanded Content */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="border-t border-mtu-gray-200 dark:border-mtu-navy-700">
              {/* Session list */}
              <div className="divide-y divide-mtu-gray-100 dark:divide-mtu-navy-800">
                {/* Weekly sessions */}
                {course.schedule?.map((item, index) => (
                  <WeeklySessionRow key={`weekly-${index}`} session={item} />
                ))}

                {/* Single sessions (non-past only) */}
                {activeSingleSessions.map(session => (
                  <SingleSessionRow key={`single-${session.id}`} session={session} />
                ))}

                {/* Empty state */}
                {(!course.schedule?.length && activeSingleSessions.length === 0) && (
                  <div className="px-5 py-6 text-center text-sm text-mtu-gray-400">
                    Bu ders için oturum bilgisi bulunmuyor
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Weekly session row ---
function WeeklySessionRow({ session }: { session: CourseScheduleItem }) {
  return (
    <div className="px-5 py-3 flex items-center gap-4 flex-wrap">
      {/* Day */}
      <div className="flex items-center gap-2 min-w-[110px]">
        <Calendar className="w-4 h-4 text-mtu-turquoise-500 shrink-0" />
        <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">
          {session.dayName}
        </span>
      </div>

      {/* Time */}
      <div className="flex items-center gap-1.5 min-w-[110px]">
        <Clock className="w-3.5 h-3.5 text-mtu-gray-400" />
        <span className="text-sm text-mtu-navy-900 dark:text-mtu-gray-300">
          {session.startTime?.slice(0, 5)} - {session.endTime?.slice(0, 5)}
        </span>
      </div>

      {/* Session type */}
      <Badge variant="outline" size="xs">
        {session.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
      </Badge>

      {/* Classroom */}
      <div className="flex items-center gap-1.5 text-sm text-mtu-gray-500 dark:text-mtu-gray-400 ml-auto">
        <MapPin className="w-3.5 h-3.5 shrink-0" />
        <span>{session.classroomName}{session.buildingName ? ` ${session.buildingName}` : ''}</span>
      </div>
    </div>
  );
}

// --- Single session row (amber highlight) ---
function SingleSessionRow({ session }: { session: SingleSession }) {
  const dateStr = session.date || session.startDateTime?.split('T')[0] || '';
  const startTime = session.startTime || session.startDateTime?.split('T')[1]?.slice(0, 5) || '';
  const endTime = session.endTime || session.endDateTime?.split('T')[1]?.slice(0, 5) || '';

  return (
    <div className="border-l-4 border-amber-500 bg-amber-500/5">
      <div className="px-5 py-3 flex items-center gap-4 flex-wrap">
        {/* Date */}
        <div className="flex items-center gap-2 min-w-[110px]">
          <Zap className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">
            {formatDate(dateStr)}
          </span>
        </div>

        {/* Time */}
        <div className="flex items-center gap-1.5 min-w-[110px]">
          <Clock className="w-3.5 h-3.5 text-mtu-gray-400" />
          <span className="text-sm text-mtu-navy-900 dark:text-mtu-gray-300">
            {startTime} - {endTime}
          </span>
        </div>

        {/* Session type */}
        <Badge variant="outline" size="xs">
          {session.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
        </Badge>

        {/* Status */}
        {session.isCurrentlyActive && <Badge variant="success" size="xs">Aktif</Badge>}
        {session.isUpcoming && <Badge variant="info" size="xs">Yaklaşan</Badge>}

        {/* Classroom */}
        {session.classroomName && (
          <div className="flex items-center gap-1.5 text-sm text-mtu-gray-500 dark:text-mtu-gray-400 ml-auto">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>{session.classroomName}{session.buildingName ? ` ${session.buildingName}` : ''}</span>
          </div>
        )}
      </div>

      {/* Notes */}
      {session.notes && (
        <div className="px-5 pb-3 pl-11 text-xs text-mtu-gray-500 dark:text-mtu-gray-500">
          {session.notes}
        </div>
      )}
    </div>
  );
}
