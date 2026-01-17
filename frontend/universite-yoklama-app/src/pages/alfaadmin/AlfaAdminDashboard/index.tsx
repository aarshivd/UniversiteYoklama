'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// ALFAADMIN DASHBOARD
// University-wide overview dashboard for AlfaAdmin (Rektör)
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { Crown, RefreshCw } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';

// Components
import SystemStatsGrid from './components/SystemStatsGrid';
import FacultyOverviewCards from './components/FacultyOverviewCards';
import RoleDistributionChart from './components/RoleDistributionChart';
import UniversityTrendChart from './components/UniversityTrendChart';

// Hook
import { useAlfaAdminDashboard } from './hooks/useAlfaAdminDashboard';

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

export default function AlfaAdminDashboard() {
  const {
    overview,
    roleDistributionData,
    trendData,
    studentsAtRisk,
    isLoading,
    refetch,
  } = useAlfaAdminDashboard();

  // Loading state
  if (isLoading && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Üniversite verileri yükleniyor...</p>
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
            <Crown className="w-7 h-7 text-yellow-400" />
            Üniversite Yönetim Paneli
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Üniversite geneli performans ve yönetim merkezi
          </p>
        </div>
        <Button
          variant="outline"
          onClick={refetch}
          disabled={isLoading}
          className="border-white/20 text-white hover:bg-white/10"
        >
          <RefreshCw
            className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`}
          />
          Yenile
        </Button>
      </motion.div>

      {/* System Stats Grid */}
      <motion.div variants={itemVariants}>
        <SystemStatsGrid
          overview={overview}
          studentsAtRiskCount={studentsAtRisk.length}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Charts Row */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RoleDistributionChart data={roleDistributionData} isLoading={isLoading} />
        <UniversityTrendChart data={trendData} isLoading={isLoading} />
      </motion.div>

      {/* Faculty Overview */}
      <motion.div variants={itemVariants}>
        <FacultyOverviewCards
          faculties={overview?.facultySummaries || []}
          isLoading={isLoading}
        />
      </motion.div>
    </motion.div>
  );
}
