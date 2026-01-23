'use client';

import { motion } from 'framer-motion';
import { History, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';

// Local components
import AttendanceStats from './components/AttendanceStats';
import AttendanceFilters from './components/AttendanceFilters';
import AttendanceTable from './components/AttendanceTable';

// Local hook
import { useAttendanceHistory } from './hooks/useAttendanceHistory';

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

export default function AttendanceHistory() {
  const { user } = useAuth();
  const {
    records,
    stats,
    courses,
    filter,
    setFilter,
    isLoading,
    error,
    refetch,
  } = useAttendanceHistory(user?.id);

  // Loading state
  if (isLoading && records.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Yoklama ge\u00e7mi\u015fi y\u00fckleniyor...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && records.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Olu\u015ftu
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
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-3">
            <History className="w-7 h-7 text-mtu-turquoise-400" />
            Yoklama Geçmişi
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            T\u00fcm yoklama kay\u0131tlar\u0131n\u0131z
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isLoading}
          className="border-white/20 text-mtu-gray-400 hover:text-white"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Yenile
        </Button>
      </motion.div>

      {/* Stats */}
      <motion.div variants={itemVariants}>
        <AttendanceStats stats={stats} isLoading={isLoading} />
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <AttendanceFilters
          filter={filter}
          onChange={setFilter}
          courses={courses}
        />
      </motion.div>

      {/* Records */}
      <motion.div variants={itemVariants}>
        <AttendanceTable records={records} isLoading={isLoading} />
      </motion.div>

      {/* Loading overlay for refetch */}
      {isLoading && records.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
        >
          <RefreshCw className="w-4 h-4 animate-spin" />
          G\u00fcncelleniyor...
        </motion.div>
      )}
    </motion.div>
  );
}
