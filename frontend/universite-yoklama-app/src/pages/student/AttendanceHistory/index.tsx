'use client';

import { motion } from 'framer-motion';
import { History, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Spinner } from '@/components/atoms/Spinner';
import { Button } from '@/components/atoms/Button';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { useSelectedSemester } from '@/hooks/useSemesters';

import AttendanceStats from './components/AttendanceStats';
import AttendanceFilters from './components/AttendanceFilters';
import AttendanceTable from './components/AttendanceTable';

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
  const { selectedSemesterId, setSelectedSemesterId } = useSelectedSemester();

  const {
    records,
    stats,
    courses,
    filter,
    setFilter,
    isLoading,
    error,
    refetch,
  } = useAttendanceHistory(user?.id, selectedSemesterId);

  if (isLoading && records.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {'Yoklama geçmişi yükleniyor...'}
          </p>
        </div>
      </div>
    );
  }

  if (error && records.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-100 dark:bg-mtu-orange-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-mtu-orange-600 dark:text-mtu-orange-400" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            {'Bir Hata Oluştu'}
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
      {}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-3">
            <History className="w-7 h-7 text-mtu-turquoise-400" />
            Yoklama Geçmişi
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {'Tüm yoklama kayıtlarınız'}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <SemesterSelector
            value={selectedSemesterId}
            onChange={setSelectedSemesterId}
            showCurrentBadge
          />
        </div>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <AttendanceStats stats={stats} isLoading={isLoading} />
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <AttendanceFilters
          filter={filter}
          onChange={setFilter}
          courses={courses}
        />
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <AttendanceTable records={records} isLoading={isLoading} />
      </motion.div>

      {}
      {isLoading && records.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
        >
          <RefreshCw className="w-4 h-4 animate-spin" />
          {'Güncelleniyor...'}
        </motion.div>
      )}
    </motion.div>
  );
}

