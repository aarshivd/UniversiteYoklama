'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Activity } from 'lucide-react';
import { Spinner } from '@/components/atoms/Spinner';

import LogStats from './components/LogStats';
import AuditLogFilters from './components/AuditLogFilters';
import AuditLogTable from './components/AuditLogTable';
import LogDetailModal from './components/LogDetailModal';

import { useAuditLogs } from './hooks/useAuditLogs';

import type { DeviceAuditLog } from '@/types/device.types';
import type { AuditLogFilters as FilterType } from './types';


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


export default function AuditLogs() {
  const [filters, setFilters] = useState<FilterType>({
    searchTerm: '',
    category: undefined,
    action: undefined,
    startDate: undefined,
    endDate: undefined,
    userId: undefined,
    departmentId: undefined,
    facultyId: undefined,
    isSuccess: undefined,
  });

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [selectedLog, setSelectedLog] = useState<DeviceAuditLog | null>(null);

  const {
    logs,
    summary,
    pagination,
    isLoading,
  } = useAuditLogs({ filters, page, pageSize });

  const handleFilterChange = (newFilters: FilterType) => {
    setFilters(newFilters);
    setPage(1);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };

  if (isLoading && logs.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Denetim kayıtları yükleniyor...</p>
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
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-mtu-navy-600 to-mtu-turquoise-600 shadow-lg shadow-mtu-turquoise-500/20">
            <Activity className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">
              Denetim Kayıtları
            </h1>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
              Sistem aktivitelerini izleyin ve denetleyin
            </p>
          </div>
        </div>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <LogStats summary={summary} />
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <AuditLogFilters
          filters={filters}
          onChange={handleFilterChange}
        />
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <AuditLogTable
          logs={logs}
          isLoading={isLoading}
          onViewDetails={setSelectedLog}
          pagination={pagination}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </motion.div>

      {}
      <LogDetailModal
        log={selectedLog}
        isOpen={selectedLog !== null}
        onClose={() => setSelectedLog(null)}
      />
    </motion.div>
  );
}

