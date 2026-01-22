'use client';

import { motion } from 'framer-motion';
import { RefreshCw, History } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';

// Components
import SessionStats from './components/SessionStats';
import SessionFilters from './components/SessionFilters';
import SessionTable from './components/SessionTable';
import SessionDetailModal from './components/SessionDetailModal';

// Hook
import { useSessionHistory } from './hooks/useSessionHistory';

export default function SessionHistory() {
  const { user } = useAuth();
  const reducedMotion = usePrefersReducedMotion();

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
  } = useSessionHistory(user?.id);

  // Animation variants with reduced motion support
  const containerVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
      };

  const itemVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

  // Loading state
  if (isLoading && sessions.length === 0) {
    return (
      <output className="flex items-center justify-center min-h-[60vh]" aria-live="polite">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" aria-hidden="true" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Oturum geçmişi yükleniyor...
          </p>
        </div>
      </output>
    );
  }

  // Error state
  if (error && sessions.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" role="alert">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Oluştu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
            Tekrar Dene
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
      {/* Header */}
      <motion.header
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <History className="w-7 h-7 text-mtu-turquoise-400" aria-hidden="true" />
            Oturum Geçmişi
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Geçmiş yoklama oturumlarını görüntüleyin
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => refetch()}
          disabled={isLoading}
          className="border-white/20 text-white hover:bg-white/10"
          aria-label="Oturum listesini yenile"
        >
          <RefreshCw
            className={cn('w-4 h-4 mr-2', isLoading && !reducedMotion && 'animate-spin')}
            aria-hidden="true"
          />
          Yenile
        </Button>
      </motion.header>

      {/* Stats */}
      <motion.div variants={itemVariants}>
        <SessionStats stats={stats} />
      </motion.div>

      {/* Filters */}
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

      {/* Sessions Table */}
      <motion.section variants={itemVariants} aria-label="Oturum listesi">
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

      {/* Refresh indicator */}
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
          Güncelleniyor...
        </motion.div>
      )}

      {/* Detail Modal */}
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
