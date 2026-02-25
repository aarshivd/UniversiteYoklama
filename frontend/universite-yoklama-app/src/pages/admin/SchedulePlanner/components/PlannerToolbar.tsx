'use client';

import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, AlertTriangle, BookOpen, Clock, FileCheck, Trash2 } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Checkbox } from '@/components/atoms/Checkbox';
import { Spinner } from '@/components/atoms/Spinner';

interface PlannerToolbarProps {
  conflictCheckEnabled: boolean;
  onToggleConflictCheck: () => void;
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
}

export default function PlannerToolbar({
  conflictCheckEnabled,
  onToggleConflictCheck,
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
}: PlannerToolbarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl p-4 mb-4 bg-white/60 dark:bg-white/5 backdrop-blur-md border border-mtu-navy-200/30 dark:border-white/10"
    >
      <div className="flex flex-wrap items-center gap-4">
        {/* Conflict Check Toggle */}
        <Checkbox
          checked={conflictCheckEnabled}
          onChange={onToggleConflictCheck}
          label="Çakışma Kontrolü"
          size="sm"
        />

        {/* Divider */}
        <div className="h-6 w-px bg-mtu-navy-200/30 dark:bg-white/10" />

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
                <FileCheck className="w-4 h-4" />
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
                <CheckCircle2 className="w-4 h-4" />
                Programı Uygula
              </>
            )}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            disabled={totalCourses === 0 || isValidating || isApplying}
            className="text-mtu-orange-500 hover:text-mtu-orange-600 hover:bg-mtu-orange-50/50 dark:hover:bg-mtu-orange-500/10"
          >
            <Trash2 className="w-4 h-4" />
            Temizle
          </Button>
        </div>

        {/* Divider */}
        <div className="h-6 w-px bg-mtu-navy-200/30 dark:bg-white/10" />

        {/* Stats */}
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="primary" size="sm">
            <BookOpen className="w-3 h-3" />
            {totalCourses} Ders
          </Badge>

          <Badge variant="secondary" size="sm">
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

          {/* Conflict Count */}
          {conflictCount > 0 && (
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
