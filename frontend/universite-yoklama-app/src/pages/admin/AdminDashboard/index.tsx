'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { LayoutDashboard, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { Badge } from '@/components/atoms/Badge';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Components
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

  const hasPendingItems =
    (pendingItems.pendingExcuses || 0) +
      (pendingItems.pendingDeviceRequests || 0) >
    0;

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
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-3">
            <LayoutDashboard className="w-7 h-7 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
            Yönetim Paneli
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            Hoş geldiniz, {user?.firstName} {user?.lastName}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {hasPendingItems && (
            <Badge variant="warning" size="md" className="animate-pulse">
              <AlertTriangle className="w-4 h-4 mr-1" />
              Bekleyen işlemler var
            </Badge>
          )}
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
            className="border-mtu-gray-300 dark:border-white/20 text-mtu-navy-900 dark:text-white hover:bg-mtu-gray-100 dark:hover:bg-white/10"
          >
            <RefreshCw
              className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`}
            />
            Yenile
          </Button>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants}>
        <AdminStatsGrid statistics={statistics} />
      </motion.div>

      {/* Pending Items + Today Sessions Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants}>
          <PendingItems items={pendingItems} onNavigate={(path) => navigate(path)} />
        </motion.div>
        <motion.div variants={itemVariants}>
          <TodaySessions sessions={todaySessions} />
        </motion.div>
      </div>

      {/* Department Stats + Recent Activities Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants}>
          <DepartmentStats stats={statistics?.departmentStats} />
        </motion.div>
        <motion.div variants={itemVariants}>
          <RecentActivities activities={recentActivities} />
        </motion.div>
      </div>

      {/* Attendance Overview */}
      <motion.div variants={itemVariants}>
        <AttendanceOverview statistics={statistics} />
      </motion.div>
    </motion.div>
  );
}
