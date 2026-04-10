'use client';

import { useState, useMemo } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, User, Building2, ChevronDown, ChevronUp, FileSearch } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { ExamLocalConflict } from '../types';

interface ExamConflictPanelProps {
  conflicts: ExamLocalConflict[];
  onShowDetailReport?: () => void;
  hasValidationConflicts?: boolean;
}

export default function ExamConflictPanel({ conflicts, onShowDetailReport, hasValidationConflicts }: ExamConflictPanelProps) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);

  const counts = useMemo(() => {
    const teacher = conflicts.filter((c) => c.type === 'teacher').length;
    const classroom = conflicts.filter((c) => c.type === 'classroom').length;
    return { teacher, classroom, total: teacher + classroom };
  }, [conflicts]);

  if (conflicts.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'rounded-xl border mb-4 overflow-hidden',
        'bg-mtu-orange-50/60 dark:bg-mtu-orange-500/10',
        'border-mtu-orange-200/60 dark:border-mtu-orange-500/30',
        'backdrop-blur-sm'
      )}
    >
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center gap-3 p-3 hover:bg-mtu-orange-100/30 dark:hover:bg-mtu-orange-500/5 transition-colors"
      >
        <AlertTriangle className="w-4.5 h-4.5 text-mtu-orange-600 dark:text-mtu-orange-400 shrink-0" />
        <div className="flex-1 text-left">
          <span className="text-sm font-semibold text-mtu-orange-800 dark:text-mtu-orange-300">
            {counts.total} Çakışma Tespit Edildi
          </span>
        </div>
        <div className="flex items-center gap-2">
          {counts.teacher > 0 && (
            <Badge variant="warning" size="xs">
              <User className="w-3 h-3" />
              {counts.teacher}
            </Badge>
          )}
          {counts.classroom > 0 && (
            <Badge variant="warning" size="xs">
              <Building2 className="w-3 h-3" />
              {counts.classroom}
            </Badge>
          )}
          {hasValidationConflicts && onShowDetailReport && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onShowDetailReport();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-red-500 to-red-600 dark:from-red-600 dark:to-red-700 text-white hover:from-red-600 hover:to-red-700 dark:hover:from-red-500 dark:hover:to-red-600 transition-all shadow-sm shadow-red-500/30 hover:shadow-md hover:shadow-red-500/40"
            >
              <FileSearch className="w-3.5 h-3.5" />
              {t('exam.conflictDetails')}
            </button>
          )}
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-mtu-orange-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-mtu-orange-500" />
          )}
        </div>
      </button>

      {/* Expanded details */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 space-y-1.5 max-h-48 overflow-y-auto">
              {conflicts.map((conflict, i) => (
                <div
                  key={`${conflict.exam1Id}-${conflict.exam2Id}-${i}`}
                  className={cn(
                    'flex items-start gap-2 p-2.5 rounded-lg text-xs',
                    'bg-white/50 dark:bg-white/5',
                    'border border-mtu-orange-200/30 dark:border-mtu-orange-500/20'
                  )}
                >
                  <div
                    className={cn(
                      'p-1 rounded-md shrink-0 mt-0.5',
                      conflict.type === 'teacher'
                        ? 'bg-mtu-turquoise-100/50 dark:bg-mtu-turquoise-500/10 text-mtu-turquoise-600'
                        : 'bg-mtu-navy-100/50 dark:bg-mtu-navy-500/10 text-mtu-navy-600'
                    )}
                  >
                    {conflict.type === 'teacher' ? (
                      <User className="w-3 h-3" />
                    ) : (
                      <Building2 className="w-3 h-3" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="font-medium text-mtu-navy-800 dark:text-mtu-gray-200">
                      {conflict.type === 'teacher' ? 'Öğretmen' : 'Derslik'}:
                    </span>{' '}
                    <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                      {conflict.message}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
