'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { motion } from 'framer-motion';
import { RefreshCw, History } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { useSelectedSemester } from '@/hooks/useSemesters';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';

import SessionStats from './components/SessionStats';
import SessionFilters from './components/SessionFilters';
import SessionTable from './components/SessionTable';
import SessionDetailModal from './components/SessionDetailModal';

import { useSessionHistory } from './hooks/useSessionHistory';

export default function SessionHistory() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const reducedMotion = usePrefersReducedMotion();
  const { selectedSemesterId, setSelectedSemesterId } = useSelectedSemester();

  const {
    sessions,
    courses,
    stats,
    filters,
    setFilters,
    resetFilters,
    currentPage,
    setCurrentPage,
    totalPages,
    isLoading,
    isLoadingDetail,
    error,
    refetch,
    selectedSession,
    isDetailModalOpen,
    openDetailModal,
    closeDetailModal,
  } = useSessionHistory(user?.id, selectedSemesterId);

  const containerVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
      };

  const itemVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

  if (isLoading && sessions.length === 0) {
    return (
      <output className="flex items-center justify-center min-h-[60vh]" aria-live="polite">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" aria-hidden="true" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('teacher.loadingSessionHistory')}
          </p>
        </div>
      </output>
    );
  }

  if (error && sessions.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" role="alert">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-100/80 dark:bg-mtu-orange-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-mtu-orange-600 dark:text-mtu-orange-400" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            {t('dashboard.errorOccurred')}
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            {t('auth.retry')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {}
      <motion.header
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-2 sm:gap-3">
            <History className="w-6 h-6 sm:w-7 sm:h-7 text-mtu-turquoise-400 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('attendance.sessionHistory')}</span>
          </h1>
          <p className="text-xs sm:text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            {t('teacher.sessionHistoryDesc')}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <SemesterSelector
            value={selectedSemesterId}
            onChange={setSelectedSemesterId}
            showCurrentBadge
          />
        </div>
      </motion.header>

      {}
      <motion.div variants={itemVariants}>
        <SessionStats stats={stats} />
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <SessionFilters
            filters={filters}
            onFiltersChange={setFilters}
            onReset={resetFilters}
            courses={courses}
          />
        </GlassCard>
      </motion.div>

      {}
      <motion.section variants={itemVariants} aria-label={t('teacher.sessionListAria')}>
        <GlassCard variant="light" padding="md">
          <SessionTable
            sessions={sessions}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            onViewDetail={openDetailModal}
            isLoading={isLoading}
            reducedMotion={reducedMotion}
          />
        </GlassCard>
      </motion.section>

      {}
      {isLoading && sessions.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={reducedMotion ? { duration: 0 } : undefined}
          className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
          role="status"
          aria-live="polite"
        >
          <RefreshCw
            className={cn('w-4 h-4', !reducedMotion && 'animate-spin')}
            aria-hidden="true"
          />
          {t('teacher.updating')}
        </motion.div>
      )}

      {}
      <SessionDetailModal
        isOpen={isDetailModalOpen}
        onClose={closeDetailModal}
        session={selectedSession}
        isLoading={isLoadingDetail}
        reducedMotion={reducedMotion}
      />
    </motion.div>
  );
}

