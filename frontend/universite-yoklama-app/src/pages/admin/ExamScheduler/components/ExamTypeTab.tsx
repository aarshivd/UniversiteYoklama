'use client';

import { cn } from '@/utils/cn';
import { EXAM_TYPE_CONFIG } from '../types';
import type { ExamType } from '../types';

// =========================================================================
// TYPES
// =========================================================================

interface ExamTypeTabProps {
  activeType: ExamType;
  onTypeChange: (type: ExamType) => void;
  disabled?: boolean;
}

// =========================================================================
// CONSTANTS
// =========================================================================

const EXAM_TABS: ExamType[] = ['Midterm', 'Final', 'Makeup'];

const ACTIVE_GRADIENT: Record<ExamType, string> = {
  Midterm: 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-600 text-white shadow-md shadow-mtu-turquoise-500/30',
  Final: 'bg-gradient-to-r from-mtu-navy-500 to-mtu-navy-600 text-white shadow-md shadow-mtu-navy-500/30',
  Makeup: 'bg-gradient-to-r from-mtu-gold-500 to-mtu-gold-600 text-white shadow-md shadow-mtu-gold-500/30',
};

const INACTIVE_HOVER: Record<ExamType, string> = {
  Midterm: 'hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10',
  Final: 'hover:bg-mtu-navy-50/50 dark:hover:bg-mtu-navy-500/10',
  Makeup: 'hover:bg-mtu-gold-50/50 dark:hover:bg-mtu-gold-500/10',
};

// =========================================================================
// COMPONENT
// =========================================================================

export default function ExamTypeTab({ activeType, onTypeChange, disabled }: ExamTypeTabProps) {
  return (
    <div className="flex items-center gap-1 p-1.5 rounded-xl glass-light bg-mtu-navy-50/60 dark:bg-mtu-navy-800/40 border border-mtu-navy-200/40 dark:border-mtu-navy-600/30 shadow-sm">
      {EXAM_TABS.map((type) => {
        const config = EXAM_TYPE_CONFIG[type];
        const isActive = activeType === type;

        return (
          <button
            key={type}
            onClick={() => onTypeChange(type)}
            disabled={disabled}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200',
              disabled && 'opacity-50 cursor-not-allowed pointer-events-none',
              isActive
                ? ACTIVE_GRADIENT[type]
                : cn(
                    'text-mtu-navy-600 dark:text-mtu-gray-400 hover:text-mtu-navy-800 dark:hover:text-white',
                    INACTIVE_HOVER[type]
                  )
            )}
          >
            {config.label}
          </button>
        );
      })}
    </div>
  );
}
