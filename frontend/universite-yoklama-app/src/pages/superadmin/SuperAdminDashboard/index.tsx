'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// SUPERADMIN DASHBOARD PAGE
// Faculty-level dashboard for deans (SuperAdmin role) — Glassmorphism design
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard,
  RefreshCw,
  Building2,
  Shield,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Components
import StatsGrid from './components/StatsGrid';
import DepartmentOverview from './components/DepartmentOverview';
import AttendanceTrendChart from './components/AttendanceTrendChart';
import RiskStudentsWidget from './components/RiskStudentsWidget';
import RecentActivities from './components/RecentActivities';

// Hook
import { useSuperAdminDashboard } from './hooks/useSuperAdminDashboard';

export default function SuperAdminDashboard() {
  const { user } = useAuth();
  const reducedMotion = usePrefersReducedMotion();

  const {
    overview,
    departments,
    studentsAtRisk,
    coursesReport,
    trendData,
    departmentsNeedingAttention,
    isLoading,
    error,
    refetch,
  } = useSuperAdminDashboard();

  // Animation variants with reduced motion support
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

  // Date and greeting
  const today = new Date();
  const formattedDate = format(today, 'd MMMM yyyy, EEEE', { locale: tr });

  const getGreeting = () => {
    const hour = today.getHours();
    if (hour < 12) return 'Günaydın';
    if (hour < 18) return 'İyi günler';
    return 'İyi akşamlar';
  };

  // Loading state
  if (isLoading && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">Fakülte verileri yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <GlassCard variant="light" padding="lg" className="max-w-md">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100/60 dark:bg-red-500/10 flex items-center justify-center border border-red-200/50 dark:border-red-500/20">
              <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-500" />
            </div>
            <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">Bir Hata Oluştu</h2>
            <p className="text-mtu-gray-600 dark:text-mtu-gray-400 mb-4">{error}</p>
            <Button variant="primary" onClick={() => refetch()}>
              Tekrar Dene
            </Button>
          </div>
        </GlassCard>
      </div>
    );
  }

  const hasRiskStudents = (studentsAtRisk?.length || 0) > 0;
  const hasAttentionNeeded = (departmentsNeedingAttention?.length || 0) > 0;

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
                  <Shield className="w-5 h-5 text-mtu-gold-500" />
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
                      <LayoutDashboard className="w-7 h-7 text-mtu-turquoise-400" />
                    </div>
                    <div>
                      <h1 className="text-2xl sm:text-3xl font-bold text-white">
                        Fakülte Yönetim Paneli
                      </h1>
                      <p className="text-mtu-gray-300 mt-1">
                        Hoş geldiniz, {user?.firstName} {user?.lastName}
                        {overview?.facultyName && (
                          <span className="ml-2 text-mtu-turquoise-400">
                            • {overview.facultyName}
                          </span>
                        )}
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

                {hasRiskStudents && (
                  <Badge variant="warning" size="md" className="animate-pulse">
                    {studentsAtRisk?.length} riskli öğrenci
                  </Badge>
                )}
                {departments && departments.length > 0 && (
                  <Badge variant="primary" size="md">
                    <Building2 className="w-3 h-3 mr-1" />
                    {departments.length} bölüm
                  </Badge>
                )}
                {hasAttentionNeeded && (
                  <Badge variant="info" size="md">
                    {departmentsNeedingAttention?.length} bölüm dikkat gerektiriyor
                  </Badge>
                )}
              </motion.div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants}>
        <StatsGrid overview={overview} />
      </motion.div>

      {/* Main Content Row — Asymmetric 12-column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        {/* Department Overview */}
        <motion.div variants={itemVariants} className="lg:col-span-7">
          <DepartmentOverview departments={overview?.departmentSummaries} />
        </motion.div>

        {/* Attendance Trend Chart */}
        <motion.div variants={itemVariants} className="lg:col-span-5">
          <AttendanceTrendChart data={trendData} />
        </motion.div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        {/* Risk Students Widget */}
        <motion.div variants={itemVariants} className="lg:col-span-5">
          <RiskStudentsWidget students={studentsAtRisk} />
        </motion.div>

        {/* Recent Activities */}
        <motion.div variants={itemVariants} className="lg:col-span-7">
          <RecentActivities courses={coursesReport} />
        </motion.div>
      </div>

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
              <span className="text-sm text-white">Güncelleniyor...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
