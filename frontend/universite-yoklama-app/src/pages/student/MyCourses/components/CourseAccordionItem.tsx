'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Clock, MapPin, Calendar, Zap, BookOpen, Beaker, User } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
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
    <GlassCard variant="default" padding="none" hover="glow" className="overflow-hidden border border-mtu-navy-100/50 dark:border-white/10">
      {/* Header - Clickable */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className="w-full px-5 py-4 flex items-center gap-4 text-left hover:bg-mtu-turquoise-50/30 dark:hover:bg-mtu-navy-800/50 transition-colors"
      >
        {/* Course Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <Badge variant="outline" size="sm" className="border-mtu-turquoise-400 text-mtu-turquoise-700 dark:text-mtu-turquoise-400">
              {course.courseCode}
            </Badge>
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
            <div className="border-t border-mtu-navy-100/50 dark:border-white/10">
              {/* Section header */}
              {(course.schedule?.length || activeSingleSessions.length > 0) && (
                <div className="px-5 py-2 bg-gradient-to-r from-mtu-turquoise-50/60 via-mtu-turquoise-50/20 to-transparent dark:from-mtu-turquoise-500/10 dark:via-transparent dark:to-transparent border-b border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/10">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                    Oturum Programı
                  </span>
                </div>
              )}

              {/* Session list */}
              <div>
                {/* Weekly sessions */}
                {course.schedule?.map((item, index) => (
                  <WeeklySessionRow key={`weekly-${index}`} session={item} index={index} />
                ))}

                {/* Single sessions (non-past only) */}
                {activeSingleSessions.map((session, index) => (
                  <SingleSessionRow key={`single-${session.id}`} session={session} index={index} />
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
    </GlassCard>
  );
}

// --- Weekly session row ---
function WeeklySessionRow({ session, index }: { session: CourseScheduleItem; index: number }) {
  const isTheoretical = session.sessionType === 'Theoretical';
  const TypeIcon = isTheoretical ? BookOpen : Beaker;
  const isEven = index % 2 === 0;

  return (
    <div className={`px-5 py-3 flex items-center gap-4 flex-wrap border-l-3 transition-colors ${
      isTheoretical ? 'border-l-mtu-turquoise-400' : 'border-l-mtu-orange-400'
    } ${isEven ? 'bg-mtu-turquoise-50/20 dark:bg-white/[0.02]' : ''}`}>
      {/* Day */}
      <div className="flex items-center gap-2 w-[120px] shrink-0">
        <Calendar className={`w-4 h-4 shrink-0 ${isTheoretical ? 'text-mtu-turquoise-500' : 'text-mtu-orange-500'}`} />
        <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">
          {session.dayName}
        </span>
      </div>

      {/* Time */}
      <div className="flex items-center gap-1.5 w-[120px] shrink-0">
        <Clock className="w-3.5 h-3.5 text-mtu-gray-400" />
        <span className="text-sm font-mono text-mtu-navy-900 dark:text-mtu-gray-300">
          {session.startTime?.slice(0, 5)} - {session.endTime?.slice(0, 5)}
        </span>
      </div>

      {/* Session type */}
      <Badge variant="outline" size="xs" className={`flex items-center gap-1 ${
        isTheoretical
          ? 'border-mtu-turquoise-400 text-mtu-turquoise-700 dark:text-mtu-turquoise-400 bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10'
          : 'border-mtu-orange-400 text-mtu-orange-700 dark:text-mtu-orange-400 bg-mtu-orange-50 dark:bg-mtu-orange-500/10'
      }`}>
        <TypeIcon className="w-3 h-3" />
        {isTheoretical ? 'Teorik' : 'Uygulama'}
      </Badge>

      {/* Classroom */}
      <div className="flex items-center gap-1.5 text-sm text-mtu-gray-500 dark:text-mtu-gray-400 ml-auto">
        <MapPin className="w-3.5 h-3.5 shrink-0 text-mtu-navy-400 dark:text-mtu-gray-500" />
        <span>{session.classroomName}{session.buildingName ? ` ${session.buildingName}` : ''}</span>
      </div>
    </div>
  );
}

// --- Single session row (gold highlight) ---
function SingleSessionRow({ session, index: _index }: { session: SingleSession; index: number }) {
  const { t } = useTranslation();
  const dateStr = session.date || session.startDateTime?.split('T')[0] || '';
  const startTime = session.startTime || session.startDateTime?.split('T')[1]?.slice(0, 5) || '';
  const endTime = session.endTime || session.endDateTime?.split('T')[1]?.slice(0, 5) || '';
  const isTheoretical = session.sessionType === 'Theoretical';
  const TypeIcon = isTheoretical ? BookOpen : Beaker;

  return (
    <div className="border-l-4 border-mtu-gold-400 bg-mtu-gold-50 dark:bg-mtu-gold-500/5">
      <div className="px-5 py-3 flex items-center gap-4 flex-wrap">
        {/* Date */}
        <div className="flex items-center gap-2 w-[120px] shrink-0">
          <Zap className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400 shrink-0" />
          <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">
            {formatDate(dateStr)}
          </span>
        </div>

        {/* Time */}
        <div className="flex items-center gap-1.5 w-[120px] shrink-0">
          <Clock className="w-3.5 h-3.5 text-mtu-gray-400" />
          <span className="text-sm font-mono text-mtu-navy-900 dark:text-mtu-gray-300">
            {startTime} - {endTime}
          </span>
        </div>

        {/* Session type */}
        <Badge variant="outline" size="xs" className={`flex items-center gap-1 ${
          isTheoretical
            ? 'border-mtu-turquoise-400 text-mtu-turquoise-700 dark:text-mtu-turquoise-400 bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10'
            : 'border-mtu-orange-400 text-mtu-orange-700 dark:text-mtu-orange-400 bg-mtu-orange-50 dark:bg-mtu-orange-500/10'
        }`}>
          <TypeIcon className="w-3 h-3" />
          {isTheoretical ? 'Teorik' : 'Uygulama'}
        </Badge>

        {/* Status */}
        {session.isCurrentlyActive && <Badge variant="success" size="xs">{t('common.active')}</Badge>}
        {session.isUpcoming && <Badge variant="info" size="xs">Yaklaşan</Badge>}

        {/* Classroom */}
        {session.classroomName && (
          <div className="flex items-center gap-1.5 text-sm text-mtu-gray-500 dark:text-mtu-gray-400 ml-auto">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-mtu-navy-400 dark:text-mtu-gray-500" />
            <span>{session.classroomName}{session.buildingName ? ` ${session.buildingName}` : ''}</span>
          </div>
        )}
      </div>

      {/* Notes */}
      {session.notes && (
        <div className="px-5 pb-3 pl-11 text-xs text-mtu-gold-600 dark:text-mtu-gold-400">
          {session.notes}
        </div>
      )}
    </div>
  );
}
