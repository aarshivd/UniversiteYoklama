'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// UNIVERSITY OVERVIEW PAGE
// Detailed university statistics for AlfaAdmin
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Building, RefreshCw } from 'lucide-react';
import { alfaAdminApi } from '@/services/api';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeStaggerVariants, safeStaggerItemVariants } from '@/utils/motion';

// Components
import UniversityStatsCard from './components/UniversityStatsCard';
import FacultyComparisonChart from './components/FacultyComparisonChart';
import RiskAnalysisPanel from './components/RiskAnalysisPanel';

export default function UniversityOverview() {
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();
  const containerVariants = safeStaggerVariants(reducedMotion);
  const itemVariants = safeStaggerItemVariants(reducedMotion);

  // Fetch overview
  const {
    data: overview,
    isLoading: overviewLoading,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ['alfaadmin', 'overview'],
    queryFn: () => alfaAdminApi.getOverviewReport(),
    staleTime: 60000,
  });

  // Fetch students at risk
  const {
    data: studentsAtRisk,
    isLoading: riskLoading,
    refetch: refetchRisk,
  } = useQuery({
    queryKey: ['alfaadmin', 'students-at-risk'],
    queryFn: () => alfaAdminApi.getStudentsAtRisk(),
    staleTime: 60000,
  });

  const isLoading = overviewLoading || riskLoading;

  const refetch = () => {
    refetchOverview();
    refetchRisk();
  };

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
            <Building className="w-7 h-7 text-mtu-turquoise-400" />
            Üniversite Özeti
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Üniversite geneli detaylı istatistikler ve performans analizi
          </p>
        </div>
        <Button
          variant="outline"
          onClick={refetch}
          disabled={isLoading}
          aria-label="Verileri yenile"
          className="border-white/20 text-white hover:bg-white/10"
        >
          <RefreshCw
            className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`}
          />
          Yenile
        </Button>
      </motion.div>

      {/* University Stats Card */}
      <motion.div variants={itemVariants}>
        <UniversityStatsCard overview={overview} isLoading={overviewLoading} />
      </motion.div>

      {/* Charts Row */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <FacultyComparisonChart
          faculties={overview?.facultySummaries || []}
          isLoading={overviewLoading}
        />
        <RiskAnalysisPanel
          faculties={overview?.facultySummaries || []}
          studentsAtRisk={studentsAtRisk || []}
          isLoading={isLoading}
        />
      </motion.div>
    </motion.div>
  );
}
