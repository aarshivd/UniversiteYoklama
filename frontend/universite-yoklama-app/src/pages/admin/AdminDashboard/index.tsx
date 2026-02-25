'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { AlertTriangle, Calendar, Plus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Components
import WelcomeBanner from './components/WelcomeBanner';
import AdminStatsGrid from './components/AdminStatsGrid';
import PendingItems from './components/PendingItems';
import TodaySessions from './components/TodaySessions';
import RecentActivities from './components/RecentActivities';
import DepartmentStats from './components/DepartmentStats';
import AttendanceOverview from './components/AttendanceOverview';

// Hook
import { useAdminDashboard } from './hooks/useAdminDashboard';

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

  const {
    statistics,
    todaySessions,
    recentActivities,
    pendingItems,
    isLoading,
    error,
    refetch,
    selectedSemesterId,
    setSelectedSemesterId,
    hasSemesters,
    hasCurrentSemester,
  } = useAdminDashboard();

  // Animation variants - respect reduced motion preference
  const containerVariants = useMemo(
    () => ({
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: { staggerChildren: reducedMotion ? 0 : 0.1 },
      },
    }),
    [reducedMotion]
  );

  const itemVariants = useMemo(
    () => ({
      hidden: { opacity: 0, y: reducedMotion ? 0 : 20 },
      visible: { opacity: 1, y: 0 },
    }),
    [reducedMotion]
  );

  // Loading state
  if (isLoading && !statistics) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Dashboard yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !statistics) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">Bir Hata Oluştu</h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="primary" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Tekrar Dene
          </Button>
        </div>
      </div>
    );
  }

  const pendingCount =
    (pendingItems.pendingExcuses || 0) +
    (pendingItems.pendingDeviceRequests || 0);
  const hasPendingItems = pendingCount > 0;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-5 lg:space-y-6"
    >
      {/* Welcome Banner */}
      <motion.div variants={itemVariants}>
        <WelcomeBanner
          userName={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim()}
          reducedMotion={reducedMotion}
          hasPendingItems={hasPendingItems}
          pendingCount={pendingCount}
          selectedSemesterId={selectedSemesterId}
          onSemesterChange={setSelectedSemesterId}
        />
      </motion.div>

      {/* No Semester Warning */}
      {!isLoading && !hasSemesters && (
        <motion.div variants={itemVariants}>
          <GlassCard variant="light" padding="sm" className="border-l-4 border-l-mtu-gold-500">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-mtu-gold-100/80 dark:bg-mtu-gold-800/30 flex items-center justify-center shrink-0 backdrop-blur-sm">
                <Calendar className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-mtu-gold-800 dark:text-mtu-gold-200">
                  Dönem Tanımlanmamış
                </h3>
                <p className="text-sm text-mtu-gold-700 dark:text-mtu-gold-300 mt-1">
                  Sistemde henüz dönem bulunmuyor. Dashboard verilerini görüntülemek için önce bir dönem oluşturmalısınız.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/admin/semesters')}
                  className="mt-3 bg-mtu-gold-600 hover:bg-mtu-gold-700"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Dönem Oluştur
                </Button>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      )}

      {/* No Current Semester Warning */}
      {!isLoading && hasSemesters && !hasCurrentSemester && (
        <motion.div variants={itemVariants}>
          <GlassCard variant="light" padding="sm" className="border-l-4 border-l-mtu-turquoise-500">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-800/30 flex items-center justify-center shrink-0 backdrop-blur-sm">
                <AlertTriangle className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-mtu-turquoise-800 dark:text-mtu-turquoise-200">
                  Aktif Dönem Seçilmemiş
                </h3>
                <p className="text-sm text-mtu-turquoise-700 dark:text-mtu-turquoise-300 mt-1">
                  Mevcut dönemlerden birini aktif olarak işaretlemeniz gerekiyor.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/admin/semesters')}
                  className="mt-3"
                >
                  Dönem Yönetimi
                </Button>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      )}

      {/* Stats Grid */}
      <motion.div variants={itemVariants}>
        <AdminStatsGrid statistics={statistics} />
      </motion.div>

      {/* Pending Items (5/12) + Today Sessions (7/12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <motion.div variants={itemVariants} className="lg:col-span-5">
          <PendingItems items={pendingItems} onNavigate={(path) => navigate(path)} />
        </motion.div>
        <motion.div variants={itemVariants} className="lg:col-span-7">
          <TodaySessions sessions={todaySessions} />
        </motion.div>
      </div>

      {/* Attendance Overview - Full Width */}
      <motion.div variants={itemVariants}>
        <AttendanceOverview statistics={statistics} />
      </motion.div>

      {/* Department Stats (7/12) + Recent Activities (5/12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <motion.div variants={itemVariants} className="lg:col-span-7">
          <DepartmentStats stats={statistics?.departmentStats} />
        </motion.div>
        <motion.div variants={itemVariants} className="lg:col-span-5">
          <RecentActivities activities={recentActivities} />
        </motion.div>
      </div>

      {/* Refresh Indicator */}
      <AnimatePresence>
        {isLoading && statistics && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-50"
          >
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-mtu-navy-900/90 dark:bg-white/10 backdrop-blur-xl border border-white/10 shadow-lg">
              <RefreshCw className="w-4 h-4 text-mtu-turquoise-400 animate-spin" />
              <span className="text-sm text-white">Güncelleniyor...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
