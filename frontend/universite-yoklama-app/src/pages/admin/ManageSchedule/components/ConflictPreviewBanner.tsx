'use client';

import { AlertTriangle } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuth } from '@/contexts/AuthContext';

interface ConflictPreviewBannerProps {
  conflictMessages: string[];
}

const DETAIL_ROLES = ['SuperAdmin', 'Admin', 'AlfaAdmin', 'Dean'];

export default function ConflictPreviewBanner({ conflictMessages }: Readonly<ConflictPreviewBannerProps>) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const showDetail = DETAIL_ROLES.includes(user?.userType ?? '');

  if (conflictMessages.length === 0) return null;

  const teacherConflicts = conflictMessages.filter(m => m.toLowerCase().includes('teacher') || m.toLowerCase().includes('öğretmen'));
  const classroomConflicts = conflictMessages.filter(m => !teacherConflicts.includes(m));

  return (
    <div className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 p-4 space-y-2">
      <div className="flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
        <p className="text-sm font-semibold text-red-700 dark:text-red-300">{t('sessionOverride.conflict.title')}</p>
      </div>

      {showDetail ? (
        <div className="space-y-2 ml-6">
          {teacherConflicts.length > 0 && (
            <div>
              <p className="text-xs font-medium text-red-600 dark:text-red-400 mb-1">{t('sessionOverride.conflict.teacherSection')}</p>
              {teacherConflicts.map((msg, i) => (
                <p key={i} className="text-xs text-red-600 dark:text-red-400">{msg}</p>
              ))}
            </div>
          )}
          {classroomConflicts.length > 0 && (
            <div>
              <p className="text-xs font-medium text-red-600 dark:text-red-400 mb-1">{t('sessionOverride.conflict.classroomSection')}</p>
              {classroomConflicts.map((msg, i) => (
                <p key={i} className="text-xs text-red-600 dark:text-red-400">{msg}</p>
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-red-600 dark:text-red-400 ml-6">{t('sessionOverride.conflict.rowGeneric')}</p>
      )}
    </div>
  );
}
