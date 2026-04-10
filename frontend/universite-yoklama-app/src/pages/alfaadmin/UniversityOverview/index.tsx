'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// UNIVERSITY OVERVIEW PAGE
// Detailed university statistics for AlfaAdmin — Glassmorphism
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Building, Calendar } from 'lucide-react';
import { alfaAdminApi } from '@/services/api';
import { useTranslation } from '@/hooks/useTranslation';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Components
import UniversityStatsCard from './components/UniversityStatsCard';
import FacultyComparisonChart from './components/FacultyComparisonChart';
import RiskAnalysisPanel from './components/RiskAnalysisPanel';
import { getCurrentDateFnsLocale } from '@/utils/date';

export default function UniversityOverview() {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();

  const containerVariants = useMemo(() => ({
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: reducedMotion ? 0 : 0.1 },
    },
  }), [reducedMotion]);

  const itemVariants = useMemo(() => ({
    hidden: { opacity: 0, y: reducedMotion ? 0 : 20 },
    visible: { opacity: 1, y: 0 },
  }), [reducedMotion]);

  // Fetch overview
  const {
    data: overview,
    isLoading: overviewLoading,
  } = useQuery({
    queryKey: ['alfaadmin', 'overview'],
    queryFn: () => alfaAdminApi.getOverviewReport(),
    staleTime: 60000,
  });

  // Fetch students at risk
  const {
    data: studentsAtRisk,
    isLoading: riskLoading,
  } = useQuery({
    queryKey: ['alfaadmin', 'students-at-risk'],
    queryFn: () => alfaAdminApi.getStudentsAtRisk(),
    staleTime: 60000,
  });

  const isLoading = overviewLoading || riskLoading;

  // Date
  const today = new Date();
  const formattedDate = format(today, 'd MMMM yyyy, EEEE', { locale: getCurrentDateFnsLocale() });

  // Loading state
  if (isLoading && !overview) {
  
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">{t('alfaAdmin.overview.loadingData')}</p>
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
      {/* Header Banner */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg" className="relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 opacity-15" aria-hidden="true">
            <div className="absolute top-0 right-0 w-64 h-64 bg-mtu-turquoise-500 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-mtu-gold-500 rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2" />
          </div>

          <div className="relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              {/* Left: Title + subtitle */}
              <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-xl bg-white/10 border border-white/15">
                  <Building className="w-7 h-7 text-mtu-turquoise-400" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white">
                    {t('alfaAdmin.overview.title')}
                  </h1>
                  <p className="text-mtu-gray-300 mt-1">
                    {t('alfaAdmin.overview.subtitle')}
                  </p>
                </div>
              </div>

              {/* Right: Date pill + badge */}
              <motion.div
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={reducedMotion ? { duration: 0 } : { delay: 0.2 }}
                className="flex flex-wrap items-center gap-3"
              >
                <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/15">
                  <Calendar className="w-4 h-4 text-mtu-turquoise-400" />
                  <span className="text-sm text-mtu-gray-200">{formattedDate}</span>
                </div>
                {overview && (
                  <Badge variant="primary" size="md">
                    {t('alfaAdmin.overview.facultyCount', { count: overview.totalFaculties })}
                  </Badge>
                )}
              </motion.div>
            </div>
          </div>
        </GlassCard>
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
