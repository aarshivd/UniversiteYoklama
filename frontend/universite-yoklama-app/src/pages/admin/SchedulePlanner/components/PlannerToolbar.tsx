'use client';

import { motion } from 'framer-motion';
import { AlertTriangle, BookOpen, Clock } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';

interface PlannerToolbarProps {
  onValidate: () => void;
  onApply: () => void;
  onClear: () => void;
  totalCourses: number;
  totalSessions: number;
  isValidating: boolean;
  isApplying: boolean;
  isValid: boolean | null;
  conflictCount: number;
  isDirty: boolean;
  isConflictCheckActive: boolean;
  localConflictCount: number;
  onToggleConflictCheck: () => void;
}

export default function PlannerToolbar({
  onValidate,
  onApply,
  onClear,
  totalCourses,
  totalSessions,
  isValidating,
  isApplying,
  isValid,
  conflictCount,
  isDirty,
  isConflictCheckActive,
  localConflictCount,
  onToggleConflictCheck,
}: PlannerToolbarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl p-4 mb-4 glass-light bg-gradient-to-r from-mtu-navy-50/70 to-mtu-turquoise-50/30 dark:from-mtu-navy-800/50 dark:to-mtu-turquoise-900/20 border border-mtu-navy-200/40 dark:border-mtu-turquoise-500/15 shadow-sm"
    >
      <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-3 sm:gap-4">
        {/* Conflict Check Toggle */}
        <Button
          variant={isConflictCheckActive ? 'secondary' : 'ghost'}
          size="sm"
          onClick={onToggleConflictCheck}
          title={isConflictCheckActive ? 'Çakışma kontrolünü kapat' : 'Çakışma kontrolünü aç'}
          className="gap-1.5"
        >
          {isConflictCheckActive ? (
            <>
              Çakışma Kontrolü
              {localConflictCount > 0 && (
                <Badge variant="warning" size="xs" className="ml-1">
                  {localConflictCount}
                </Badge>
              )}
            </>
          ) : (
            'Çakışma Kapalı'
          )}
        </Button>

        {/* Divider */}
        <div className="hidden sm:block h-6 w-px bg-mtu-navy-200/30 dark:bg-white/10" />

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onValidate}
            disabled={isValidating || totalCourses === 0}
          >
            {isValidating ? (
              <>
                <Spinner size="xs" variant="white" />
                Doğrulanıyor...
              </>
            ) : (
              <>
                Doğrula
              </>
            )}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={onApply}
            disabled={isApplying || isValid !== true || totalCourses === 0}
          >
            {isApplying ? (
              <>
                <Spinner size="xs" variant="white" />
                Uygulanıyor...
              </>
            ) : (
              <>
                Programı Uygula
              </>
            )}
          </Button>

          <Button
            variant="action"
            size="sm"
            onClick={onClear}
            disabled={totalCourses === 0 || isValidating || isApplying}
          >
            Temizle
          </Button>
        </div>

        {/* Divider */}
        <div className="hidden sm:block h-6 w-px bg-mtu-navy-200/30 dark:bg-white/10" />

        {/* Stats */}
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="navy" size="sm">
            <BookOpen className="w-3 h-3" />
            {totalCourses} Ders
          </Badge>

          <Badge variant="primary" size="sm">
            <Clock className="w-3 h-3" />
            {totalSessions} Oturum
          </Badge>

          {/* Validation Status */}
          {isValid === true && (
            <Badge variant="success" size="sm" dot dotPulse>
              Geçerli
            </Badge>
          )}

          {isValid === false && (
            <Badge variant="error" size="sm" dot>
              Geçersiz
            </Badge>
          )}

          {isValid === null && isDirty && totalSessions > 0 && (
            <Badge variant="orange" size="sm">
              <AlertTriangle className="w-3 h-3" />
              Doğrulama Bekleniyor
            </Badge>
          )}

          {/* Conflict Count */}
          {isConflictCheckActive && conflictCount > 0 && (
            <Badge variant="warning" size="sm">
              <AlertTriangle className="w-3 h-3" />
              {conflictCount} Çakışma
            </Badge>
          )}
        </div>
      </div>
    </motion.div>
  );
}
