'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// SUPERADMIN DASHBOARD PAGE
// Faculty-level dashboard for deans (SuperAdmin role)
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { LayoutDashboard, RefreshCw, Building2 } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { Badge } from '@/components/atoms/Badge';

// Components
import StatsGrid from './components/StatsGrid';
import DepartmentOverview from './components/DepartmentOverview';
import AttendanceTrendChart from './components/AttendanceTrendChart';
import RiskStudentsWidget from './components/RiskStudentsWidget';
import RecentActivities from './components/RecentActivities';

// Hook
import { useSuperAdminDashboard } from './hooks/useSuperAdminDashboard';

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

export default function SuperAdminDashboard() {
  const { user } = useAuth();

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

  // Loading state
  if (isLoading && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Fakülte verileri yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Bir Hata Oluştu</h2>
          <p className="text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="primary" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Tekrar Dene
          </Button>
        </div>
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
      {/* Header */}
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <LayoutDashboard className="w-7 h-7 text-mtu-turquoise-400" />
            Fakülte Yönetim Paneli
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Hoş geldiniz, {user?.firstName} {user?.lastName}
            {overview?.facultyName && (
              <span className="ml-2 text-mtu-turquoise-400">
                • {overview.facultyName}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {hasRiskStudents && (
            <Badge variant="warning" size="md" className="animate-pulse">
              {studentsAtRisk?.length} riskli öğrenci
            </Badge>
          )}
          {departments && departments.length > 0 && (
            <Badge variant="default" size="md">
              <Building2 className="w-3 h-3 mr-1" />
              {departments.length} bölüm
            </Badge>
          )}
          {hasAttentionNeeded && (
            <Badge variant="info" size="md">
              <Building2 className="w-3 h-3 mr-1" />
              {departmentsNeedingAttention?.length} bölüm dikkat gerektiriyor
            </Badge>
          )}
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
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants}>
        <StatsGrid overview={overview} />
      </motion.div>

      {/* Main Content Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Overview */}
        <motion.div variants={itemVariants}>
          <DepartmentOverview departments={overview?.departmentSummaries} />
        </motion.div>

        {/* Attendance Trend Chart */}
        <motion.div variants={itemVariants}>
          <AttendanceTrendChart data={trendData} />
        </motion.div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Risk Students Widget */}
        <motion.div variants={itemVariants}>
          <RiskStudentsWidget students={studentsAtRisk} />
        </motion.div>

        {/* Recent Activities */}
        <motion.div variants={itemVariants}>
          <RecentActivities courses={coursesReport} />
        </motion.div>
      </div>
    </motion.div>
  );
}
