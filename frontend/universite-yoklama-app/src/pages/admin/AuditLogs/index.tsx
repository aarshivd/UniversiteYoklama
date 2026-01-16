'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';

// Components
import LogStats from './components/LogStats';
import AuditLogFilters from './components/AuditLogFilters';
import AuditLogTable from './components/AuditLogTable';
import LogDetailModal from './components/LogDetailModal';

// Hook
import { useAuditLogs } from './hooks/useAuditLogs';

// Types
import type { AuditLog, AuditLogFilters as FilterType } from './types';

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

export default function AuditLogs() {
  // Filters state
  const [filters, setFilters] = useState<FilterType>({
    search: '',
    activityType: undefined,
    startDate: undefined,
    endDate: undefined,
    userId: undefined,
  });

  // Detail modal state
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  // Fetch data
  const {
    logs,
    summary,
    isLoading,
    refetch,
  } = useAuditLogs({ filters });

  // Loading state
  if (isLoading && logs.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Denetim kayıtları yükleniyor...</p>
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
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Activity className="w-7 h-7 text-mtu-turquoise-400" />
            Denetim Kayıtları
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Sistem aktivitelerini izleyin
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => refetch()}
          disabled={isLoading}
          className="border-white/20 text-white hover:bg-white/10"
        >
          <RefreshCw
            className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`}
          />
          Yenile
        </Button>
      </motion.div>

      {/* Stats */}
      <motion.div variants={itemVariants}>
        <LogStats summary={summary} />
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <AuditLogFilters
          filters={filters}
          onChange={setFilters}
        />
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <AuditLogTable
          logs={logs}
          isLoading={isLoading}
          onViewDetails={setSelectedLog}
        />
      </motion.div>

      {/* Detail Modal */}
      <LogDetailModal
        log={selectedLog}
        onClose={() => setSelectedLog(null)}
      />
    </motion.div>
  );
}
