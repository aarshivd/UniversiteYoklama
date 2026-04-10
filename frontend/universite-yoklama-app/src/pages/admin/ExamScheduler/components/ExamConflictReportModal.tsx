'use client';

import { useMemo } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import {
  AlertTriangle,
  User,
  Building2,
  Copy,
  CalendarX2,
  Clock,
  BookOpen,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { cn } from '@/utils/cn';
import { EXAM_TYPE_CONFIG } from '../types';
import type { ExamType } from '../types';
import type { ExamBatchValidationResult, ExamBatchConflict } from '@/types/exam.types';

// ═══════════════════════════════════════════════════════════════════════════════
// CONFLICT TYPE CONFIG
// ═══════════════════════════════════════════════════════════════════════════════

const CONFLICT_TYPE_CONFIG: Record<string, {
  icon: typeof AlertTriangle;
  labelKey: string;
  colorClasses: {
    bg: string;
    border: string;
    text: string;
    iconBg: string;
    badge: string;
  };
}> = {
  TeacherOverlap: {
    icon: User,
    labelKey: 'exam.teacherConflict',
    colorClasses: {
      bg: 'bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/10',
      border: 'border-mtu-turquoise-200/60 dark:border-mtu-turquoise-500/30',
      text: 'text-mtu-turquoise-700 dark:text-mtu-turquoise-300',
      iconBg: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20',
      badge: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-700 dark:text-mtu-turquoise-300 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/30',
    },
  },
  ClassroomOverlap: {
    icon: Building2,
    labelKey: 'exam.classroomConflict',
    colorClasses: {
      bg: 'bg-mtu-navy-50/60 dark:bg-mtu-navy-500/10',
      border: 'border-mtu-navy-200/60 dark:border-mtu-navy-500/30',
      text: 'text-mtu-navy-700 dark:text-mtu-navy-300',
      iconBg: 'bg-mtu-navy-100 dark:bg-mtu-navy-500/20',
      badge: 'bg-mtu-navy-100 dark:bg-mtu-navy-500/20 text-mtu-navy-700 dark:text-mtu-navy-300 border-mtu-navy-200/50 dark:border-mtu-navy-500/30',
    },
  },
  DuplicateCourseExam: {
    icon: Copy,
    labelKey: 'exam.duplicateCourseExam',
    colorClasses: {
      bg: 'bg-mtu-orange-50/60 dark:bg-mtu-orange-500/10',
      border: 'border-mtu-orange-200/60 dark:border-mtu-orange-500/30',
      text: 'text-mtu-orange-700 dark:text-mtu-orange-300',
      iconBg: 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20',
      badge: 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20 text-mtu-orange-700 dark:text-mtu-orange-300 border-mtu-orange-200/50 dark:border-mtu-orange-500/30',
    },
  },
  DateRange: {
    icon: CalendarX2,
    labelKey: 'exam.dateRangeConflict',
    colorClasses: {
      bg: 'bg-mtu-gold-50/60 dark:bg-mtu-gold-500/10',
      border: 'border-mtu-gold-200/60 dark:border-mtu-gold-500/30',
      text: 'text-mtu-gold-700 dark:text-mtu-gold-300',
      iconBg: 'bg-mtu-gold-100 dark:bg-mtu-gold-500/20',
      badge: 'bg-mtu-gold-100 dark:bg-mtu-gold-500/20 text-mtu-gold-700 dark:text-mtu-gold-300 border-mtu-gold-200/50 dark:border-mtu-gold-500/30',
    },
  },
  ClassSessionOverlap: {
    icon: Clock,
    labelKey: 'exam.sessionConflict',
    colorClasses: {
      bg: 'bg-red-50/60 dark:bg-red-500/10',
      border: 'border-red-200/60 dark:border-red-500/30',
      text: 'text-red-700 dark:text-red-300',
      iconBg: 'bg-red-100 dark:bg-red-500/20',
      badge: 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 border-red-200/50 dark:border-red-500/30',
    },
  },
};

const DEFAULT_CONFLICT_CONFIG = CONFLICT_TYPE_CONFIG['TeacherOverlap']!;

function getConflictConfig(type: string): typeof DEFAULT_CONFLICT_CONFIG {
  return CONFLICT_TYPE_CONFIG[type] ?? DEFAULT_CONFLICT_CONFIG;
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONFLICT CARD
// ═══════════════════════════════════════════════════════════════════════════════

function ConflictCard({
  conflict,
  index,
  examType,
}: {
  conflict: ExamBatchConflict;
  index: number;
  examType: ExamType;
}) {
  const { t } = useTranslation();
  const config = getConflictConfig(conflict.conflictType);
  const Icon = config.icon;
  const typeConfig = EXAM_TYPE_CONFIG[examType];

  return (
    <div
      className={cn(
        'rounded-xl border overflow-hidden transition-all',
        config.colorClasses.bg,
        config.colorClasses.border,
      )}
    >
      {/* Conflict Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-inherit">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={cn('p-1.5 rounded-lg', config.colorClasses.iconBg)}>
            <Icon className={cn('w-4 h-4', config.colorClasses.text)} />
          </div>
          <div className="min-w-0">
            <h4 className={cn('text-sm font-bold', config.colorClasses.text)}>
              #{index + 1} — {t(config.labelKey)}
            </h4>
          </div>
        </div>
        <Badge
          variant="default"
          size="xs"
          className={cn('border shrink-0', config.colorClasses.badge)}
        >
          {conflict.severity === 'Error' ? t('exam.severityError') : t('exam.severityWarning')}
        </Badge>
      </div>

      {/* Side-by-side exam cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-inherit">
        {/* Exam 1 */}
        <div className="p-4 space-y-2">
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-mtu-gray-400 dark:text-mtu-gray-500">
              {t('exam.exam1')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <BookOpen className={cn('w-4 h-4 shrink-0', typeConfig.textClass)} />
            <span className="text-sm font-bold text-mtu-navy-900 dark:text-white truncate">
              {conflict.exam1CourseName}
            </span>
          </div>
        </div>

        {/* Exam 2 */}
        {conflict.exam2CourseName ? (
          <div className="p-4 space-y-2">
            <div className="flex items-center gap-1.5 mb-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-mtu-gray-400 dark:text-mtu-gray-500">
                {t('exam.exam2')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <BookOpen className={cn('w-4 h-4 shrink-0', typeConfig.textClass)} />
              <span className="text-sm font-bold text-mtu-navy-900 dark:text-white truncate">
                {conflict.exam2CourseName}
              </span>
            </div>
          </div>
        ) : (
          <div className="p-4 flex items-center justify-center">
            <span className="text-xs text-mtu-gray-400 dark:text-mtu-gray-500 italic">
              —
            </span>
          </div>
        )}
      </div>

      {/* Footer: resource + message */}
      <div className="px-4 py-2.5 border-t border-inherit bg-white/40 dark:bg-white/5">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-mtu-orange-500 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-xs text-mtu-navy-700 dark:text-mtu-gray-300">
              {conflict.message}
            </p>
            {conflict.resourceName && (
              <p className="text-[10px] text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5">
                {t('exam.conflictResource')}: <span className="font-semibold">{conflict.resourceName}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN MODAL
// ═══════════════════════════════════════════════════════════════════════════════

interface ExamConflictReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  validationResult: ExamBatchValidationResult | null;
  examType: ExamType;
}

export default function ExamConflictReportModal({
  isOpen,
  onClose,
  validationResult,
  examType,
}: ExamConflictReportModalProps) {
  const { t } = useTranslation();

  const groupedCounts = useMemo(() => {
    if (!validationResult) return {};
    const counts: Record<string, number> = {};
    for (const c of validationResult.conflicts) {
      counts[c.conflictType] = (counts[c.conflictType] || 0) + 1;
    }
    return counts;
  }, [validationResult]);

  if (!validationResult || validationResult.conflicts.length === 0) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('exam.conflictReport')}
      description={t('exam.conflictReportDesc')}
      size="3xl"
      footer={
        <div className="flex items-center justify-end">
          <Button variant="outline" onClick={onClose}>
            {t('common.close')}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Summary badges */}
        <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-mtu-navy-200/30 dark:border-white/10">
          <Badge variant="warning" size="sm" className="font-semibold">
            <AlertTriangle className="w-3.5 h-3.5" />
            {validationResult.conflictCount} {t('exam.conflict')}
          </Badge>
          {Object.entries(groupedCounts).map(([type, count]) => {
            const config = getConflictConfig(type);
            const Icon = config.icon;
            return (
              <Badge
                key={type}
                variant="default"
                size="sm"
                className={cn('border font-medium', config.colorClasses.badge)}
              >
                <Icon className="w-3 h-3" />
                {count} {t(config.labelKey)}
              </Badge>
            );
          })}
        </div>

        {/* Conflict cards */}
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          {validationResult.conflicts.map((conflict, i) => (
            <ConflictCard
              key={`${conflict.exam1TempId}-${conflict.exam2TempId ?? 'single'}-${i}`}
              conflict={conflict}
              index={i}
              examType={examType}
            />
          ))}
        </div>
      </div>
    </Modal>
  );
}
