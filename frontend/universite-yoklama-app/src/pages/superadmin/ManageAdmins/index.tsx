'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE ADMINS PAGE
// Admin (Department Advisor) management for SuperAdmin
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Users, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';

// Components
import AdminTable from './components/AdminTable';
import AdminFilters from './components/AdminFilters';
import AdminDetailModal from './components/AdminDetailModal';
import RemoveAdvisorModal from './components/RemoveAdvisorModal';

// Hook & Types
import { useManageAdmins } from './hooks/useManageAdmins';
import { defaultFilters, type AdminFilters as FilterType } from './types';
import type { UserListItem } from '@/types/user.types';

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

export default function ManageAdmins() {
  // Filters state
  const [filters, setFilters] = useState<FilterType>(defaultFilters);

  // Modal states
  const [viewingAdmin, setViewingAdmin] = useState<UserListItem | null>(null);
  const [removingAdmin, setRemovingAdmin] = useState<UserListItem | null>(null);

  // Fetch data
  const { admins, departments, stats, isLoading, error, refetch } = useManageAdmins({
    filters,
  });

  // Handlers
  const handleView = (admin: UserListItem) => {
    setViewingAdmin(admin);
  };

  const handleRemoveAdvisor = (admin: UserListItem) => {
    setViewingAdmin(null);
    setRemovingAdmin(admin);
  };

  // Loading state
  if (isLoading && admins.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Adminler yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <GlassCard variant="strong" padding="lg" className="max-w-md">
          <div className="text-center">
            <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">
              Veriler Yüklenemedi
            </h3>
            <p className="text-mtu-gray-400 mb-4">
              Adminler yüklenirken bir hata oluştu. Lütfen tekrar deneyin.
            </p>
            <Button onClick={() => refetch()} variant="primary">
              <RefreshCw className="w-4 h-4 mr-2" />
              Yeniden Dene
            </Button>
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
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Users className="w-7 h-7 text-mtu-turquoise-400" />
            Danışman Yönetimi
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            {stats.total} danışman • {stats.active} aktif • {stats.withDepartment} atanmış
          </p>
        </div>
        <div className="flex items-center gap-3">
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

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <AdminFilters
          filters={filters}
          onChange={setFilters}
          departments={departments}
        />
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <AdminTable
          admins={admins}
          isLoading={isLoading}
          onView={handleView}
          onRemoveAdvisor={handleRemoveAdvisor}
        />
      </motion.div>

      {/* Detail Modal */}
      <AdminDetailModal
        admin={viewingAdmin}
        onClose={() => setViewingAdmin(null)}
      />

      {/* Remove Advisor Modal */}
      <RemoveAdvisorModal
        admin={removingAdmin}
        onClose={() => setRemovingAdmin(null)}
        onSuccess={() => refetch()}
      />
    </motion.div>
  );
}
