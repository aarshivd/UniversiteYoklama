'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// ALFAADMIN DASHBOARD
// University-wide overview dashboard for AlfaAdmin (Rektör) — Glassmorphism
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { tr, enUS, ar, fr } from 'date-fns/locale';
import { Crown, RefreshCw, Calendar } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Components
import SystemStatsGrid from './components/SystemStatsGrid';
import FacultyOverviewCards from './components/FacultyOverviewCards';
import RoleDistributionChart from './components/RoleDistributionChart';

// Hook
import { useAlfaAdminDashboard } from './hooks/useAlfaAdminDashboard';

export default function AlfaAdminDashboard() {
  const { t, language } = useTranslation();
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

  const {
    overview,
    roleDistributionData,
    studentsAtRisk,
    isLoading,
  } = useAlfaAdminDashboard();

  // Date and greeting
  const today = new Date();
  const getDateLocale = () => {
    switch (language) {
      case 'en': return enUS;
      case 'ar': return ar;
      case 'fr': return fr;
      default: return tr;
    }
  };
  const formattedDate = format(today, 'd MMMM yyyy, EEEE', { locale: getDateLocale() });

  const getGreeting = () => {
    const hour = today.getHours();
    if (hour < 12) return t('dashboard.greeting');
    if (hour < 18) return t('dashboard.greeting');
    return t('dashboard.greeting');
  };

  // Loading state
  if (isLoading && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">{t('alfaAdmin.loadingUniversityData')}</p>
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
      {/* Header — WelcomeBanner style */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg" className="relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 opacity-15" aria-hidden="true">
            <div className="absolute top-0 right-0 w-64 h-64 bg-mtu-turquoise-500 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-mtu-gold-500 rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2" />
          </div>

          <div className="relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              {/* Left: Greeting + Info */}
              <div>
                <motion.div
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
                  animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
                  className="flex items-center gap-2 mb-2"
                >
                  <Crown className="w-5 h-5 text-mtu-gold-500" />
                  <span className="text-sm text-mtu-turquoise-400 font-medium">
                    {getGreeting()}
                  </span>
                </motion.div>

                <motion.div
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  transition={reducedMotion ? { duration: 0 } : { delay: 0.1 }}
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 rounded-xl bg-white/10 border border-white/15">
                      <Crown className="w-7 h-7 text-mtu-gold-400" />
                    </div>
                    <div>
                      <h1 className="text-2xl sm:text-3xl font-bold text-white">
                        {t('alfaAdmin.universityManagementPanel')}
                      </h1>
                      <p className="text-mtu-gray-300 mt-1">
                        {t('alfaAdmin.universityManagementPanelDesc')}
                      </p>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Right: Date + Badges */}
              <motion.div
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                transition={reducedMotion ? { duration: 0 } : { delay: 0.2 }}
                className="flex flex-wrap items-center gap-3"
              >
                {/* Date pill */}
                <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/15">
                  <Calendar className="w-4 h-4 text-mtu-turquoise-400" />
                  <span className="text-sm text-mtu-gray-200">{formattedDate}</span>
                </div>

                {overview && (
                  <Badge variant="primary" size="md">
                    {t('alfaAdmin.facultyCountBadge', { count: overview.totalFaculties })}
                  </Badge>
                )}
              </motion.div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* System Stats Grid */}
      <motion.div variants={itemVariants}>
        <SystemStatsGrid
          overview={overview}
          studentsAtRiskCount={studentsAtRisk.length}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Role Distribution Chart */}
      <motion.div variants={itemVariants}>
        <RoleDistributionChart data={roleDistributionData} isLoading={isLoading} />
      </motion.div>

      {/* Faculty Overview */}
      <motion.div variants={itemVariants}>
        <FacultyOverviewCards
          faculties={overview?.facultySummaries || []}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Background refresh indicator */}
      <AnimatePresence>
        {isLoading && overview && (
          <motion.div
            className="fixed bottom-6 right-6 z-50"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-mtu-navy-900/90 backdrop-blur-sm border border-white/10 shadow-lg">
              <RefreshCw className="w-4 h-4 text-mtu-turquoise-400 animate-spin" />
              <span className="text-sm text-white">{t('alfaAdmin.updating')}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
