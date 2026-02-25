'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown, Clock, MapPin, Calendar, Zap, BookOpen, Users, AlertTriangle, Beaker,
} from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { SessionTemplate, SingleSession } from '@/types/course.types';
import type { TeacherCourse } from '../types';
import { dayNames, dayShortNames, courseTypeConfig } from '../types';

interface TeacherCourseAccordionItemProps {
  course: TeacherCourse;
  isExpanded: boolean;
  onToggle: () => void;
}

function formatDate(dateStr: string): string {
  const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const date = new Date(dateStr);
  return `${date.getDate()} ${months[date.getMonth()]}`;
}

export default function TeacherCourseAccordionItem({
  course,
  isExpanded,
  onToggle,
}: Readonly<TeacherCourseAccordionItemProps>) {
  const activeSingleSessions = useMemo(() => {
    if (!course.singleSessions?.length) return [];
    return course.singleSessions
      .filter(ss => ss.isActive && !ss.isPast)
      .sort((a, b) => a.startDateTime.localeCompare(b.startDateTime));
  }, [course.singleSessions]);

  const singleSessionCount = activeSingleSessions.length;

  const scheduleDays = useMemo(() => {
    if (!course.sessionTemplates?.length) return '';
    const uniqueDays = [...new Set(course.sessionTemplates.map(s => s.dayOfWeek))];
    uniqueDays.sort((a, b) => a - b);
    return uniqueDays.map(d => dayShortNames[d]).join(', ');
  }, [course.sessionTemplates]);

  const typeConfig = courseTypeConfig[course.courseType];

  return (
    <div className={cn(
      'rounded-2xl overflow-hidden transition-all duration-300',
      'bg-white/80 dark:bg-mtu-navy-800/60',
      'backdrop-blur-xl',
      'border border-mtu-navy-200/40 dark:border-white/10',
      'shadow-[0_2px_16px_rgba(38,47,89,0.05)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.12)]',
      'hover:shadow-[0_6px_28px_rgba(38,47,89,0.09)] dark:hover:shadow-[0_6px_28px_rgba(0,0,0,0.2)]',
      'hover:border-mtu-turquoise-200/50 dark:hover:border-mtu-turquoise-500/20',
      isExpanded && 'shadow-[0_8px_32px_rgba(18,167,205,0.10)] dark:shadow-[0_8px_32px_rgba(18,167,205,0.08)] border-mtu-turquoise-300/50 dark:border-mtu-turquoise-500/25 ring-1 ring-mtu-turquoise-200/20 dark:ring-mtu-turquoise-500/10'
    )}>
      {/* Header */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className={cn(
          'w-full px-5 py-4 flex items-center gap-4 text-left transition-all duration-200',
          'hover:bg-gradient-to-r hover:from-mtu-turquoise-50/40 hover:to-transparent dark:hover:from-white/[0.03] dark:hover:to-transparent',
          isExpanded && 'bg-gradient-to-r from-mtu-turquoise-50/30 to-transparent dark:from-mtu-turquoise-500/[0.04] dark:to-transparent'
        )}
      >
        {/* Left color accent */}
        <div className={cn(
          'w-1 self-stretch rounded-full shrink-0 transition-all duration-300',
          isExpanded
            ? 'bg-gradient-to-b from-mtu-turquoise-500 to-mtu-turquoise-300 dark:from-mtu-turquoise-400 dark:to-mtu-turquoise-600 shadow-[0_0_8px_rgba(18,167,205,0.3)]'
            : 'bg-mtu-navy-200/40 dark:bg-white/10'
        )} />

        {/* Course Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
            {/* Course code */}
            <span className={cn(
              'px-3 py-1 rounded-lg text-xs font-bold border',
              typeConfig.bgColor, typeConfig.color, typeConfig.borderColor,
            )}>
              {course.courseCode}
            </span>

            {/* Course name */}
            <span className="text-[15px] font-semibold text-mtu-navy-900 dark:text-white truncate">
              {course.courseName}
            </span>
          </div>

          {/* Meta info */}
          <div className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-mtu-turquoise-500" />
              <span className="font-semibold text-mtu-navy-700 dark:text-mtu-gray-300">{course.studentCount}</span>
              <span className="text-mtu-gray-400 dark:text-mtu-gray-500 text-xs">öğrenci</span>
            </span>
            <span className="flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-mtu-navy-400 dark:text-mtu-navy-300" />
              <span className="font-semibold text-mtu-navy-700 dark:text-mtu-gray-300">{course.totalSessionCount}</span>
              <span className="text-mtu-gray-400 dark:text-mtu-gray-500 text-xs">oturum</span>
            </span>
            {scheduleDays && (
              <span className="hidden sm:flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-mtu-navy-300 dark:text-mtu-gray-500" />
                <span className="text-xs font-medium text-mtu-navy-500 dark:text-mtu-gray-400">{scheduleDays}</span>
              </span>
            )}
          </div>
        </div>

        {/* Right side badges */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Active session glow */}
          {course.hasActiveSession && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-mtu-turquoise-500/10 dark:bg-mtu-turquoise-500/15 border border-mtu-turquoise-300/40 dark:border-mtu-turquoise-500/25">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-mtu-turquoise-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-mtu-turquoise-500" />
              </span>
              <span className="text-[11px] font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400 hidden sm:inline">Aktif</span>
            </div>
          )}

          {/* Risk indicator */}
          {course.riskStudentsCount > 0 && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-mtu-orange-500/10 dark:bg-mtu-orange-500/15 border border-mtu-orange-300/40 dark:border-mtu-orange-500/25">
              <AlertTriangle className="w-3 h-3 text-mtu-orange-500" />
              <span className="text-[11px] font-bold text-mtu-orange-600 dark:text-mtu-orange-400">{course.riskStudentsCount}</span>
            </div>
          )}

          {/* Single session count */}
          {singleSessionCount > 0 && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-mtu-gold-500/10 dark:bg-mtu-gold-500/15 border border-mtu-gold-300/40 dark:border-mtu-gold-500/25">
              <Zap className="w-3 h-3 text-mtu-gold-500" />
              <span className="text-[11px] font-bold text-mtu-gold-600 dark:text-mtu-gold-400">{singleSessionCount}</span>
            </div>
          )}

          {/* Chevron */}
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            className={cn(
              'p-1 rounded-lg transition-colors',
              isExpanded
                ? 'text-mtu-turquoise-500 bg-mtu-turquoise-500/10 dark:bg-mtu-turquoise-500/15'
                : 'text-mtu-gray-400 dark:text-mtu-gray-500'
            )}
          >
            <ChevronDown className="w-4 h-4" />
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
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            <div className="border-t border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/10">
              {/* Session table header */}
              <div className="hidden sm:grid grid-cols-[140px_140px_100px_1fr] px-5 py-2 bg-mtu-navy-50/50 dark:bg-white/[0.02] border-b border-mtu-navy-100/20 dark:border-white/5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-mtu-navy-400 dark:text-mtu-gray-500">Gün / Tarih</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-mtu-navy-400 dark:text-mtu-gray-500">Saat</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-mtu-navy-400 dark:text-mtu-gray-500">Tür</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-mtu-navy-400 dark:text-mtu-gray-500 text-right">Derslik</span>
              </div>

              <div className="divide-y divide-mtu-navy-100/15 dark:divide-white/5">
                {/* Weekly sessions */}
                {course.sessionTemplates?.map((item, index) => (
                  <WeeklySessionRow key={`weekly-${index}`} session={item} />
                ))}

                {/* Single sessions */}
                {activeSingleSessions.map(session => (
                  <SingleSessionRow key={`single-${session.id}`} session={session} />
                ))}
              </div>

              {/* Empty state */}
              {(!course.sessionTemplates?.length && activeSingleSessions.length === 0) && (
                <div className="px-5 py-8 text-center">
                  <Calendar className="w-8 h-8 mx-auto mb-2 text-mtu-gray-300 dark:text-mtu-gray-600" />
                  <p className="text-sm text-mtu-gray-400 dark:text-mtu-gray-500">
                    Bu ders için oturum bilgisi bulunmuyor
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Weekly session row ---
function WeeklySessionRow({ session }: { session: SessionTemplate }) {
  const isTheoretical = session.sessionType === 'Theoretical';

  return (
    <div className={cn(
      'px-5 py-3 flex items-center gap-4 flex-wrap transition-all duration-150',
      'sm:grid sm:grid-cols-[140px_140px_100px_1fr] sm:gap-3',
      'hover:bg-gradient-to-r',
      isTheoretical
        ? 'hover:from-mtu-turquoise-50/40 hover:to-transparent dark:hover:from-mtu-turquoise-500/[0.04] dark:hover:to-transparent'
        : 'hover:from-mtu-orange-50/40 hover:to-transparent dark:hover:from-mtu-orange-500/[0.04] dark:hover:to-transparent'
    )}>
      {/* Day */}
      <div className="flex items-center gap-2 min-w-[110px]">
        <div className="p-1.5 rounded-lg bg-mtu-navy-100/50 dark:bg-mtu-navy-700/40">
          <Calendar className="w-3.5 h-3.5 text-mtu-navy-500 dark:text-mtu-navy-300" />
        </div>
        <span className="text-sm font-bold text-mtu-navy-800 dark:text-white">
          {dayNames[session.dayOfWeek] || ''}
        </span>
      </div>

      {/* Time */}
      <div className="flex items-center gap-1.5 min-w-[110px]">
        <Clock className="w-3.5 h-3.5 text-mtu-turquoise-500" />
        <span className="text-sm font-semibold text-mtu-navy-700 dark:text-mtu-gray-200 tabular-nums">
          {session.startTime?.slice(0, 5)} – {session.endTime?.slice(0, 5)}
        </span>
      </div>

      {/* Session type */}
      <div>
        <span className={cn(
          'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border',
          isTheoretical
            ? 'bg-mtu-turquoise-100/70 dark:bg-mtu-turquoise-500/15 text-mtu-turquoise-700 dark:text-mtu-turquoise-400 border-mtu-turquoise-200/60 dark:border-mtu-turquoise-500/25'
            : 'bg-mtu-orange-100/70 dark:bg-mtu-orange-500/15 text-mtu-orange-700 dark:text-mtu-orange-400 border-mtu-orange-200/60 dark:border-mtu-orange-500/25'
        )}>
          {isTheoretical
            ? <BookOpen className="w-3 h-3" />
            : <Beaker className="w-3 h-3" />
          }
          {isTheoretical ? 'Teorik' : 'Uygulama'}
        </span>
      </div>

      {/* Classroom */}
      <div className="flex items-center gap-1.5 text-sm text-mtu-gray-600 dark:text-mtu-gray-400 sm:justify-end">
        <MapPin className="w-3.5 h-3.5 text-mtu-gray-400 shrink-0" />
        <span className="font-medium">{session.classroomName}</span>
        {session.buildingName && (
          <span className="text-mtu-gray-400 dark:text-mtu-gray-500">· {session.buildingName}</span>
        )}
      </div>
    </div>
  );
}

// --- Single session row ---
function SingleSessionRow({ session }: { session: SingleSession }) {
  const dateStr = session.date || session.startDateTime?.split('T')[0] || '';
  const startTime = session.startTime || session.startDateTime?.split('T')[1]?.slice(0, 5) || '';
  const endTime = session.endTime || session.endDateTime?.split('T')[1]?.slice(0, 5) || '';

  return (
    <div className="relative">
      {/* Gold left accent */}
      <div className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-mtu-gold-400 to-mtu-gold-300 dark:from-mtu-gold-500 dark:to-mtu-gold-600" />

      <div className={cn(
        'pl-5 pr-5 py-3 flex items-center gap-4 flex-wrap transition-all duration-150',
        'sm:grid sm:grid-cols-[140px_140px_100px_1fr] sm:gap-3',
        'bg-mtu-gold-50/20 dark:bg-mtu-gold-500/[0.03]',
        'hover:bg-mtu-gold-50/40 dark:hover:bg-mtu-gold-500/[0.06]'
      )}>
        {/* Date */}
        <div className="flex items-center gap-2 min-w-[110px]">
          <div className="p-1.5 rounded-lg bg-mtu-gold-100/70 dark:bg-mtu-gold-500/15">
            <Zap className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" />
          </div>
          <span className="text-sm font-bold text-mtu-navy-800 dark:text-white">
            {formatDate(dateStr)}
          </span>
        </div>

        {/* Time */}
        <div className="flex items-center gap-1.5 min-w-[110px]">
          <Clock className="w-3.5 h-3.5 text-mtu-gold-500" />
          <span className="text-sm font-semibold text-mtu-navy-700 dark:text-mtu-gray-200 tabular-nums">
            {startTime} – {endTime}
          </span>
        </div>

        {/* Session type + Status */}
        <div className="flex items-center gap-2">
          <span className={cn(
            'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border',
            session.sessionType === 'Theoretical'
              ? 'bg-mtu-turquoise-100/70 dark:bg-mtu-turquoise-500/15 text-mtu-turquoise-700 dark:text-mtu-turquoise-400 border-mtu-turquoise-200/60 dark:border-mtu-turquoise-500/25'
              : 'bg-mtu-orange-100/70 dark:bg-mtu-orange-500/15 text-mtu-orange-700 dark:text-mtu-orange-400 border-mtu-orange-200/60 dark:border-mtu-orange-500/25'
          )}>
            {session.sessionType === 'Theoretical'
              ? <BookOpen className="w-3 h-3" />
              : <Beaker className="w-3 h-3" />
            }
            {session.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
          </span>
        </div>

        {/* Classroom + Status */}
        <div className="flex items-center gap-2 sm:justify-end">
          {session.isCurrentlyActive && <Badge variant="success" size="xs">Aktif</Badge>}
          {session.isUpcoming && <Badge variant="info" size="xs">Yaklaşan</Badge>}
          {session.classroomName && (
            <div className="flex items-center gap-1.5 text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
              <MapPin className="w-3.5 h-3.5 text-mtu-gray-400 shrink-0" />
              <span className="font-medium">{session.classroomName}</span>
            </div>
          )}
        </div>
      </div>

      {/* Notes */}
      {session.notes && (
        <div className="pl-8 pr-5 pb-2.5 text-xs text-mtu-gold-600 dark:text-mtu-gold-400/80 italic bg-mtu-gold-50/20 dark:bg-mtu-gold-500/[0.03]">
          {session.notes}
        </div>
      )}
    </div>
  );
}
