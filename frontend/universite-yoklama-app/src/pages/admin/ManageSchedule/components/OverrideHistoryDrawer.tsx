'use client';

import { useQuery } from '@tanstack/react-query';
import { X, Clock, CheckCircle, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '@/hooks/useTranslation';
import { sessionOverridesApi } from '@/services/api';
import { Spinner } from '@/components/atoms/Spinner';
import { Badge } from '@/components/atoms/Badge';

interface OverrideHistoryDrawerProps {
  templateId: number;
  onClose: () => void;
}

export default function OverrideHistoryDrawer({ templateId, onClose }: Readonly<OverrideHistoryDrawerProps>) {
  const { t } = useTranslation();

  const { data: overrides = [], isLoading } = useQuery({
    queryKey: ['session-overrides-history', templateId],
    queryFn: () => sessionOverridesApi.getAll({ sessionTemplateId: templateId }),
    staleTime: 30_000,
  });

  const sorted = [...overrides].sort((a, b) =>
    new Date(b.overrideDate).getTime() - new Date(a.overrideDate).getTime()
  );

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-60 flex justify-end bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm h-full bg-white dark:bg-mtu-navy-900 shadow-2xl flex flex-col"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-mtu-navy-100/50 dark:border-white/10">
            <h2 className="text-base font-semibold text-mtu-navy-900 dark:text-white">
              {t('sessionOverride.history.drawerTitle')}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-mtu-gray-400 hover:text-mtu-navy-900 hover:bg-mtu-navy-100/60 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Spinner size="md" />
              </div>
            ) : sorted.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Clock className="w-10 h-10 text-mtu-gray-300 dark:text-mtu-gray-600 mb-3" />
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('sessionOverride.history.empty')}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {sorted.map((override) => (
                  <div
                    key={override.id}
                    className="p-4 rounded-xl border bg-mtu-navy-50/50 dark:bg-white/5 border-mtu-navy-100/50 dark:border-white/8 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-mono text-mtu-navy-700 dark:text-mtu-navy-200">
                        {override.overrideDate}
                      </span>
                      {override.isCancelled ? (
                        <Badge variant="error" size="xs" className="flex items-center gap-1">
                          <XCircle className="w-3 h-3" />
                          {t('sessionOverride.badges.cancelled')}
                        </Badge>
                      ) : (
                        <Badge variant="info" size="xs" className="flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          {t('sessionOverride.badges.modified')}
                        </Badge>
                      )}
                    </div>

                    {override.overrideClassroomName && (
                      <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">
                        {t('sessionOverride.classroomChanged', { original: '', override: override.overrideClassroomName })}
                      </p>
                    )}
                    {override.overrideTimeRange && (
                      <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">
                        {override.overrideTimeRange}
                      </p>
                    )}
                    {override.notes && (
                      <p className="text-xs italic text-mtu-gray-500 dark:text-mtu-gray-400">
                        {override.notes}
                      </p>
                    )}

                    {!override.isActive && (
                      <p className="text-xs text-mtu-gray-400 dark:text-mtu-gray-500">
                        ({t('common.inactive')})
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
