'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// USER MANAGEMENT PAGE (AlfaAdmin)
// Unified SuperAdmin + Admin + Teacher management with glassmorphism
// ═══════════════════════════════════════════════════════════════════════════════

import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useMutation } from '@tanstack/react-query';
import {
  Users,
  Shield,
  UserCog,
  UserCheck,
  UserPlus,
  BookOpen,
  AlertTriangle,
} from 'lucide-react';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { StatCard } from '@/components/molecules/StatCard';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { alfaAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

import UserFilters from './components/UserFilters';
import UserTable from './components/UserTable';
import UserDetailDrawer from './components/UserDetailDrawer';
import PromoteToDeanModal from './components/PromoteToDeanModal';
import RemoveDeanModal from './components/RemoveDeanModal';
import ReassignDeanModal from './components/ReassignDeanModal';
import PromoteToAdminModal from './components/PromoteToAdminModal';
import DemoteToTeacherModal from './components/DemoteToTeacherModal';

import { useManageSuperAdmins } from './hooks/useManageSuperAdmins';
import { defaultFilters, type AlfaUserFilters, type AlfaUnifiedUser } from './types';

export default function ManageSuperAdmins() {
  const [filters, setFilters] = useState<AlfaUserFilters>(defaultFilters);
  const [viewingUser, setViewingUser] = useState<AlfaUnifiedUser | null>(null);
  const [promotingUser, setPromotingUser] = useState<AlfaUnifiedUser | null>(null);
  const [removingUser, setRemovingUser] = useState<AlfaUnifiedUser | null>(null);
  const [reassigningUser, setReassigningUser] = useState<AlfaUnifiedUser | null>(null);
  const [promotingToAdmin, setPromotingToAdmin] = useState<AlfaUnifiedUser | null>(null);
  const [demotingToTeacher, setDemotingToTeacher] = useState<AlfaUnifiedUser | null>(null);

  const {
    users,
    faculties,
    facultiesWithoutDean,
    stats,
    isLoading,
    error,
  } = useManageSuperAdmins({ filters });

  const reducedMotion = usePrefersReducedMotion();

  // Fix dean assignments on page load (one-time data fix)
  const fixMutation = useMutation({
    mutationFn: () => alfaAdminApi.fixDeanAssignments(),
    onSuccess: (fixedCount: number) => {
  
      if (fixedCount > 0) {
        toast.success(`${fixedCount} dekan ataması düzeltildi.`);
      }
    },
  });

  useEffect(() => {
  
    fixMutation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const containerVariants = useMemo(() => ({
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: reducedMotion ? 0 : 0.1 } },
  }), [reducedMotion]);

  const itemVariants = useMemo(() => ({
    hidden: reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  }), [reducedMotion]);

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

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <GlassCard variant="light" padding="lg" className="max-w-md">
          <div className="text-center">
            <AlertTriangle className="w-12 h-12 text-mtu-orange-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">Veriler Yüklenemedi</h3>
            <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
              Kullanıcılar yüklenirken bir hata oluştu. Lütfen sayfayı yenileyin.
            </p>
          </div>
        </GlassCard>
      </div>
    );
  }

  const totalUsers = stats.totalSuperAdmins + stats.totalAdmins + stats.totalTeachers;

  // Handlers for drawer actions
  const handlePromoteFromDrawer = (user: AlfaUnifiedUser) => {
  
    setViewingUser(null);
    setPromotingUser(user);
  };

  const handleRemoveFromDrawer = (user: AlfaUnifiedUser) => {
  
    setViewingUser(null);
    setRemovingUser(user);
  };

  const handleReassignFromDrawer = (user: AlfaUnifiedUser) => {
  
    setViewingUser(null);
    setReassigningUser(user);
  };

  const handlePromoteToAdminFromDrawer = (user: AlfaUnifiedUser) => {
  
    setViewingUser(null);
    setPromotingToAdmin(user);
  };

  const handleDemoteToTeacherFromDrawer = (user: AlfaUnifiedUser) => {
  
    setViewingUser(null);
    setDemotingToTeacher(user);
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      {/* Gradient Header */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg">
          <div className="relative overflow-hidden">
            {/* Blur Decorations */}
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-mtu-turquoise-400/20 rounded-full blur-3xl" />
            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-mtu-gold-400/15 rounded-full blur-3xl" />

            <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
                  <Users className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
                </div>
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-2xl font-bold text-white">Kullanıcı Yönetimi</h1>
                    <Badge variant="primary">{totalUsers} kullanıcı</Badge>
                  </div>
                  <p className="text-mtu-gray-200 dark:text-mtu-gray-300 mt-1">
                    Dekan, danışman ve öğretmen rollerini yönetin
                  </p>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 lg:gap-4">
          <StatCard
            title="Dekanlar"
            value={stats.totalSuperAdmins}
            icon={Shield}
            variant="gold"
            subtitle="SuperAdmin"
          />
          <StatCard
            title="Aktif Dekan"
            value={stats.activeSuperAdmins}
            icon={UserCheck}
            variant="turquoise"
            subtitle="Görevde"
          />
          <StatCard
            title="Danışmanlar"
            value={stats.totalAdmins}
            icon={UserCog}
            variant="navy"
            subtitle="Admin"
          />
          <StatCard
            title="Öğretmenler"
            value={stats.totalTeachers}
            icon={BookOpen}
            variant="orange"
            subtitle="Öğretmen"
          />
          <StatCard
            title="Yükseltilebilir"
            value={stats.promotableAdmins}
            icon={UserPlus}
            variant="gold"
            subtitle="Dekan adayı"
          />
          <StatCard
            title="Dekansız Fakülte"
            value={stats.facultiesWithoutDean}
            icon={AlertTriangle}
            variant="orange"
            subtitle="Atama bekliyor"
          />
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <UserFilters filters={filters} onChange={setFilters} faculties={faculties} />
      </motion.div>

      {/* User Table */}
      <motion.div variants={itemVariants}>
        <UserTable
          users={users}
          isLoading={isLoading}
          onView={(user) => setViewingUser(user)}
          onPromote={(user) => setPromotingUser(user)}
          onRemoveDean={(user) => setRemovingUser(user)}
          onPromoteToAdmin={(user) => setPromotingToAdmin(user)}
          onDemoteToTeacher={(user) => setDemotingToTeacher(user)}
        />
      </motion.div>

      {/* Detail Drawer */}
      <UserDetailDrawer
        user={viewingUser}
        onClose={() => setViewingUser(null)}
        onPromote={handlePromoteFromDrawer}
        onRemoveDean={handleRemoveFromDrawer}
        onReassign={handleReassignFromDrawer}
        onPromoteToAdmin={handlePromoteToAdminFromDrawer}
        onDemoteToTeacher={handleDemoteToTeacherFromDrawer}
      />

      {/* Promote to Dean Modal */}
      <PromoteToDeanModal
        user={promotingUser}
        facultiesWithoutDean={facultiesWithoutDean}
        onClose={() => setPromotingUser(null)}
      />

      {/* Remove Dean Modal */}
      <RemoveDeanModal user={removingUser} onClose={() => setRemovingUser(null)} />

      {/* Reassign Dean Modal */}
      <ReassignDeanModal
        user={reassigningUser}
        facultiesWithoutDean={facultiesWithoutDean}
        onClose={() => setReassigningUser(null)}
      />

      {/* Promote Teacher to Admin Modal */}
      <PromoteToAdminModal
        user={promotingToAdmin}
        onClose={() => setPromotingToAdmin(null)}
      />

      {/* Demote Admin to Teacher Modal */}
      <DemoteToTeacherModal
        user={demotingToTeacher}
        onClose={() => setDemotingToTeacher(null)}
      />
    </motion.div>
  );
}
