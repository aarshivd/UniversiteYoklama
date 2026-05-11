'use client';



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
import { useTranslation } from '@/hooks/useTranslation';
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
  const { t } = useTranslation();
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

  const fixMutation = useMutation({
    mutationFn: () => alfaAdminApi.fixDeanAssignments(),
    onSuccess: (fixedCount: number) => {

      if (fixedCount > 0) {
        toast.success(t('alfaAdmin.userManagement.deanAssignmentsFixed', { count: String(fixedCount) }));
      }
    },
  });

  useEffect(() => {

    fixMutation.mutate();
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
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">{t('alfaAdmin.userManagement.loadingUsers')}</p>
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
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">{t('alfaAdmin.userManagement.errorLoadTitle')}</h3>
            <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
              {t('alfaAdmin.userManagement.errorLoadDesc')}
            </p>
          </div>
        </GlassCard>
      </div>
    );
  }

  const totalUsers = stats.totalSuperAdmins + stats.totalAdmins + stats.totalTeachers;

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
      {}
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg">
          <div className="relative overflow-hidden">
            {}
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-mtu-turquoise-400/20 rounded-full blur-3xl" />
            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-mtu-gold-400/15 rounded-full blur-3xl" />

            <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
                  <Users className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
                </div>
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-2xl font-bold text-white">{t('alfaAdmin.userManagement.pageTitle')}</h1>
                    <Badge variant="primary">{t('alfaAdmin.userManagement.userCount', { count: String(totalUsers) })}</Badge>
                  </div>
                  <p className="text-mtu-gray-200 dark:text-mtu-gray-300 mt-1">
                    {t('alfaAdmin.userManagement.pageSubtitle')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 lg:gap-4">
          <StatCard
            title={t('alfaAdmin.userManagement.statDeansTitle')}
            value={stats.totalSuperAdmins}
            icon={Shield}
            variant="gold"
            subtitle={t('alfaAdmin.userManagement.statDeansSubtitle')}
          />
          <StatCard
            title={t('alfaAdmin.userManagement.statActiveDeansTitle')}
            value={stats.activeSuperAdmins}
            icon={UserCheck}
            variant="turquoise"
            subtitle={t('alfaAdmin.userManagement.statActiveDeansSubtitle')}
          />
          <StatCard
            title={t('alfaAdmin.userManagement.statAdminsTitle')}
            value={stats.totalAdmins}
            icon={UserCog}
            variant="navy"
            subtitle={t('alfaAdmin.userManagement.statAdminsSubtitle')}
          />
          <StatCard
            title={t('alfaAdmin.userManagement.statTeachersTitle')}
            value={stats.totalTeachers}
            icon={BookOpen}
            variant="orange"
            subtitle={t('alfaAdmin.userManagement.statTeachersSubtitle')}
          />
          <StatCard
            title={t('alfaAdmin.userManagement.statPromotableTitle')}
            value={stats.promotableAdmins}
            icon={UserPlus}
            variant="gold"
            subtitle={t('alfaAdmin.userManagement.statPromotableSubtitle')}
          />
          <StatCard
            title={t('alfaAdmin.userManagement.statNoDeanTitle')}
            value={stats.facultiesWithoutDean}
            icon={AlertTriangle}
            variant="orange"
            subtitle={t('alfaAdmin.userManagement.statNoDeanSubtitle')}
          />
        </div>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <UserFilters filters={filters} onChange={setFilters} faculties={faculties} />
      </motion.div>

      {}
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

      {}
      <UserDetailDrawer
        user={viewingUser}
        onClose={() => setViewingUser(null)}
        onPromote={handlePromoteFromDrawer}
        onRemoveDean={handleRemoveFromDrawer}
        onReassign={handleReassignFromDrawer}
        onPromoteToAdmin={handlePromoteToAdminFromDrawer}
        onDemoteToTeacher={handleDemoteToTeacherFromDrawer}
      />

      {}
      <PromoteToDeanModal
        user={promotingUser}
        facultiesWithoutDean={facultiesWithoutDean}
        onClose={() => setPromotingUser(null)}
      />

      {}
      <RemoveDeanModal user={removingUser} onClose={() => setRemovingUser(null)} />

      {}
      <ReassignDeanModal
        user={reassigningUser}
        facultiesWithoutDean={facultiesWithoutDean}
        onClose={() => setReassigningUser(null)}
      />

      {}
      <PromoteToAdminModal
        user={promotingToAdmin}
        onClose={() => setPromotingToAdmin(null)}
      />

      {}
      <DemoteToTeacherModal
        user={demotingToTeacher}
        onClose={() => setDemotingToTeacher(null)}
      />
    </motion.div>
  );
}

