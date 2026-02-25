'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// USER MANAGEMENT PAGE
// Glassmorphism unified admin + teacher management for SuperAdmin
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  UserCog,
  UserCheck,
  UserMinus,
  Building2,
  Shield,
  AlertTriangle,
} from 'lucide-react';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { StatCard } from '@/components/molecules/StatCard';

// Components
import UserFilters from './components/UserFilters';
import UserTable from './components/UserTable';
import PromoteModal from './components/PromoteModal';
import RemoveAdvisorModal from './components/RemoveAdvisorModal';
import DepartmentWarningBanner from './components/DepartmentWarningBanner';

// Hook & Types
import { useUserManagement } from './hooks/useUserManagement';
import { defaultFilters, type UserManagementFilters, type UnifiedUser } from './types';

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

export default function UserManagement() {
  // Filters state
  const [filters, setFilters] = useState<UserManagementFilters>(defaultFilters);

  // Modal states
  const [promotingUser, setPromotingUser] = useState<UnifiedUser | null>(null);
  const [removingUser, setRemovingUser] = useState<UnifiedUser | null>(null);

  // Fetch data
  const {
    users,
    departments,
    departmentsWithoutAdvisor,
    stats,
    isLoading,
    error,
  } = useUserManagement({ filters });

  // Handlers
  const handlePromote = (user: UnifiedUser) => {
    setPromotingUser(user);
  };

  const handleRemove = (user: UnifiedUser) => {
    setRemovingUser(user);
  };

  // Loading state
  if (isLoading && users.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">Kullanıcılar yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <GlassCard variant="light" padding="lg" className="max-w-md">
          <div className="text-center">
            <AlertTriangle className="w-12 h-12 text-mtu-orange-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
              Veriler Yüklenemedi
            </h3>
            <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
              Kullanıcılar yüklenirken bir hata oluştu. Lütfen sayfayı yenileyin.
            </p>
          </div>
        </GlassCard>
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
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
                <Users className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
              </div>
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl font-bold text-white">Kullanıcı Yönetimi</h1>
                  <Badge variant="primary">
                    {stats.totalAdmins + stats.totalTeachers} kullanıcı
                  </Badge>
                </div>
                <p className="text-mtu-gray-200 dark:text-mtu-gray-300 mt-1">
                  Danışman ve öğretmen atamalarını yönetin
                </p>
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 lg:gap-4">
          <StatCard
            title="Toplam Danışman"
            value={stats.totalAdmins}
            icon={UserCog}
            variant="navy"
            subtitle="Bölüm danışmanı"
          />
          <StatCard
            title="Aktif Danışman"
            value={stats.activeAdmins}
            icon={UserCheck}
            variant="turquoise"
            subtitle="Görevde"
          />
          <StatCard
            title="Yükseltilebilir"
            value={stats.promotableTeachers}
            icon={Users}
            variant="gold"
            subtitle="Öğretmen"
          />
          <StatCard
            title="Boş Pozisyon"
            value={stats.departmentsWithoutAdvisor}
            icon={Building2}
            variant="orange"
            subtitle="Danışman bekliyor"
          />
          <StatCard
            title="Toplam Kullanıcı"
            value={stats.totalAdmins + stats.totalTeachers}
            icon={Shield}
            variant="default"
            subtitle="Danışman + Öğretmen"
          />
        </div>
      </motion.div>

      {/* Department Warning Banner */}
      {departmentsWithoutAdvisor.length > 0 && (
        <motion.div variants={itemVariants}>
          <DepartmentWarningBanner departments={departmentsWithoutAdvisor} />
        </motion.div>
      )}

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <UserFilters
          filters={filters}
          onChange={setFilters}
          departments={departments}
        />
      </motion.div>

      {/* Unified Table */}
      <motion.div variants={itemVariants}>
        <UserTable
          users={users}
          isLoading={isLoading}
          onPromote={handlePromote}
          onRemove={handleRemove}
        />
      </motion.div>

      {/* Promote Modal */}
      <PromoteModal
        user={promotingUser}
        departmentsWithoutAdvisor={departmentsWithoutAdvisor}
        onClose={() => setPromotingUser(null)}
      />

      {/* Remove Advisor Modal */}
      <RemoveAdvisorModal
        user={removingUser}
        onClose={() => setRemovingUser(null)}
      />
    </motion.div>
  );
}
