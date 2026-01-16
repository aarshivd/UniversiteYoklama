'use client';

import { motion } from 'framer-motion';
import { RefreshCw, FileCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { Badge } from '@/components/atoms/Badge';

// Components
import ExcuseFilters from './components/ExcuseFilters';
import ExcuseList from './components/ExcuseList';
import ExcuseReviewModal from './components/ExcuseReviewModal';

// Hook
import { useExcuseApprovals } from './hooks/useExcuseApprovals';

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function ExcuseApprovals() {
  const { user } = useAuth();

  const {
    excuses,
    courses,
    stats,
    filters,
    setFilters,
    setStatusFilter,
    setSearchQuery,
    resetFilters,
    isLoading,
    isReviewing,
    error,
    refetch,
    reviewExcuse,
    selectedExcuse,
    isReviewModalOpen,
    openReviewModal,
    closeReviewModal,
  } = useExcuseApprovals(user?.id);

  // Loading state
  if (isLoading && excuses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Mazeretler yükleniyor...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && excuses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Oluştu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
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
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <FileCheck className="w-7 h-7 text-mtu-turquoise-400" />
            Mazeret Onayları
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Öğrenci mazeret taleplerini inceleyin ve onaylayın
          </p>
        </div>
        <div className="flex items-center gap-3">
          {stats.pending > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/30">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              <span className="text-sm font-medium text-amber-400">
                {stats.pending} bekleyen talep
              </span>
            </div>
          )}
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
            className="border-white/20 text-white hover:bg-white/10"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Yenile
          </Button>
        </div>
      </motion.div>

      {/* Stats Summary */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-white/5 border border-white/10">
          <p className="text-xs text-mtu-gray-400 mb-1">Toplam</p>
          <p className="text-xl font-bold text-white">{stats.totalExcuses}</p>
        </div>
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
          <p className="text-xs text-mtu-gray-400 mb-1">Bekleyen</p>
          <p className="text-xl font-bold text-amber-400">{stats.pending}</p>
        </div>
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
          <p className="text-xs text-mtu-gray-400 mb-1">Onaylanan</p>
          <p className="text-xl font-bold text-emerald-400">{stats.approved}</p>
        </div>
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30">
          <p className="text-xs text-mtu-gray-400 mb-1">Reddedilen</p>
          <p className="text-xl font-bold text-red-400">{stats.rejected}</p>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <ExcuseFilters
            filters={filters}
            onFiltersChange={setFilters}
            onStatusChange={setStatusFilter}
            onSearchChange={setSearchQuery}
            onReset={resetFilters}
            courses={courses}
            stats={stats}
          />
        </GlassCard>
      </motion.div>

      {/* Excuse List */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <ExcuseList
            excuses={excuses}
            onReview={openReviewModal}
            isLoading={isLoading}
          />
        </GlassCard>
      </motion.div>

      {/* Review Modal */}
      <ExcuseReviewModal
        isOpen={isReviewModalOpen}
        onClose={closeReviewModal}
        excuse={selectedExcuse}
        onReview={reviewExcuse}
        isReviewing={isReviewing}
      />
    </motion.div>
  );
}
