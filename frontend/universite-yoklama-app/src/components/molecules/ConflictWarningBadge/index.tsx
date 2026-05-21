'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useDebounce } from '@/hooks/useDebounce';
import { scheduleApi } from '@/services/api/scheduleApi';
import type { ConflictCheckResult } from '@/types/course.types';

interface ConflictWarningBadgeBaseProps {
  classroomId?: number | null;
  teacherId?: number | null;
  courseId?: number;
  delay?: number;
}

interface TemplateModeProps extends ConflictWarningBadgeBaseProps {
  mode: 'template';
  dayOfWeek?: number;
  startTime?: string;
  endTime?: string;
  excludeTemplateId?: number;
}

interface SingleSessionModeProps extends ConflictWarningBadgeBaseProps {
  mode: 'singleSession';
  date?: string;
  startTime?: string;
  endTime?: string;
  excludeTemplateId?: number;
  excludeSingleSessionId?: number;
}

export type ConflictWarningBadgeProps = TemplateModeProps | SingleSessionModeProps;

export function ConflictWarningBadge(props: ConflictWarningBadgeProps) {
  const { t } = useTranslation();
  const { classroomId, teacherId, courseId, mode, delay = 300 } = props;
  const [conflict, setConflict] = useState<ConflictCheckResult | null>(null);
  const [loading, setLoading] = useState(false);

  const debouncedClassroomId = useDebounce(classroomId ?? 0, delay);
  const debouncedTeacherId = useDebounce(teacherId ?? 0, delay);
  const debouncedStart = useDebounce(props.startTime ?? '', delay);
  const debouncedEnd = useDebounce(props.endTime ?? '', delay);
  const debouncedKey3 = useDebounce(
    mode === 'template' ? String(props.dayOfWeek ?? '') : props.date ?? '',
    delay,
  );

  useEffect(() => {
    if (
      !debouncedClassroomId ||
      !debouncedTeacherId ||
      !debouncedStart ||
      !debouncedEnd ||
      !debouncedKey3
    ) {
      setConflict(null);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const fetcher =
      mode === 'template'
        ? scheduleApi.checkTemplateConflict({
            classroomId: debouncedClassroomId,
            teacherId: debouncedTeacherId,
            courseId,
            dayOfWeek: Number(debouncedKey3),
            startTime: debouncedStart,
            endTime: debouncedEnd,
            sessionType: 'Theoretical',
          } as any)
        : scheduleApi.checkSingleSessionConflict({
            classroomId: debouncedClassroomId,
            teacherId: debouncedTeacherId,
            courseId,
            date: debouncedKey3,
            startTime: debouncedStart,
            endTime: debouncedEnd,
            excludeTemplateId: (props as SingleSessionModeProps).excludeTemplateId,
            excludeSingleSessionId: (props as SingleSessionModeProps).excludeSingleSessionId,
          });

    fetcher
      .then((res) => {
        if (!cancelled) setConflict(res);
      })
      .catch(() => {
        if (!cancelled) setConflict(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    debouncedClassroomId,
    debouncedTeacherId,
    debouncedStart,
    debouncedEnd,
    debouncedKey3,
    mode,
    courseId,
  ]);

  if (loading) return null;
  if (!conflict?.hasConflict) return null;

  return (
    <div
      role="alert"
      className="mt-1.5 p-2 bg-mtu-orange-50/80 dark:bg-mtu-orange-500/10 border border-mtu-orange-200 dark:border-mtu-orange-500/30 rounded-lg flex items-start gap-2"
    >
      <AlertTriangle
        className="w-4 h-4 text-mtu-orange-600 dark:text-mtu-orange-400 flex-shrink-0 mt-0.5"
        aria-hidden="true"
      />
      <div className="text-xs text-mtu-orange-900 dark:text-mtu-orange-200 leading-snug">
        <strong className="block">{t('classroom.conflictWarning')}</strong>
        {conflict.conflictDetails.slice(0, 2).map((c, i) => (
          <p key={i} className="mt-0.5">
            {c.message}
          </p>
        ))}
        {conflict.conflictDetails.length === 0 &&
          conflict.conflictMessages.slice(0, 2).map((m, i) => (
            <p key={i} className="mt-0.5">
              {m}
            </p>
          ))}
      </div>
    </div>
  );
}

export default ConflictWarningBadge;
