'use client';

import { motion } from 'framer-motion';
import { Pencil, Ban } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import ScheduleBlockCard from '@/components/molecules/ScheduleBlockCard';
import type { ScheduleBlockType } from '@/utils/scheduleBlockTheme';
import type { CalendarSession } from '../types';
import type { ExamType } from '@/types/exam.types';

interface CalendarCellProps {
  sessions: CalendarSession[];
  onSessionClick: (session: CalendarSession) => void;
}

function mapExamTypeToBlockType(examType?: ExamType): ScheduleBlockType {
  if (examType === 'Final') return 'exam-final';
  if (examType === 'Makeup') return 'exam-makeup';
  return 'exam-midterm';
}

function getBlockType(session: CalendarSession): ScheduleBlockType {
  if (session.isExam) return mapExamTypeToBlockType(session.examType);
  return session.sessionType === 'Practical' ? 'practical' : 'theoretical';
}

function calculateDurationMinutes(start: string, end: string): number {
  const [sh = 0, sm = 0] = start.split(':').map(Number);
  const [eh = 0, em = 0] = end.split(':').map(Number);
  return (eh * 60 + em) - (sh * 60 + sm);
}

export default function CalendarCell({ sessions, onSessionClick }: Readonly<CalendarCellProps>) {
  const { t } = useTranslation();
  if (sessions.length === 0) {
    return (
      <div className="h-full min-h-[100px] border-r border-b border-mtu-navy-100/15 dark:border-white/5" />
    );
  }

  return (
    <div className="h-full min-h-[100px] border-r border-b border-mtu-navy-100/15 dark:border-white/5 p-1 flex flex-col gap-1">
      {sessions.map((session, index) => {
        const isCancelled = !!session.isCancelled;
        const blockType = getBlockType(session);
        const startHHmm = session.startTime.slice(0, 5);
        const endHHmm = session.endTime.slice(0, 5);
        const durationMin = session.isExam ? calculateDurationMinutes(startHHmm, endHHmm) : undefined;

        const extraBadges = (
          <>
            {isCancelled && (
              <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-mtu-orange-200 text-mtu-orange-900 text-[8px] font-semibold leading-none">
                <Ban className="w-2 h-2" />
                {t('sessionOverride.badges.shortCancelled')}
              </span>
            )}
            {session.isOneTime && !session.isExam && !isCancelled && (
              <span className="inline-flex items-center px-1 py-0.5 rounded bg-mtu-gold-200 text-mtu-gold-900 text-[8px] font-semibold leading-none">
                {t('sessionOverride.badges.shortOneTime')}
              </span>
            )}
            {session.hasOverride && !isCancelled && (
              <span className="inline-flex items-center px-1 py-0.5 rounded bg-white/30 text-[8px] font-semibold leading-none" title={t('sessionOverride.tooltip.modified')}>
                <Pencil className="w-2 h-2" />
              </span>
            )}
          </>
        );

        return (
          <motion.div
            key={session.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.04 }}
          >
            <ScheduleBlockCard
              type={blockType}
              courseCode={session.courseCode}
              courseName={session.courseName}
              teacherName={session.teacherName || '—'}
              classroom={session.classroomName || '—'}
              timeRange={`${startHHmm} - ${endHHmm}`}
              examDurationMinutes={durationMin}
              isCancelled={isCancelled}
              extraBadges={extraBadges}
              onClick={() => onSessionClick(session)}
            />
          </motion.div>
        );
      })}
    </div>
  );
}

