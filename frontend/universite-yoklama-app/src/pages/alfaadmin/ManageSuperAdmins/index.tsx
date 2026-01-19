'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE SUPERADMINS PAGE
// Dean management for AlfaAdmin
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, RefreshCw, Search, Filter, X } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Modal } from '@/components/organisms/Modal';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeStaggerVariants, safeStaggerItemVariants } from '@/utils/motion';

import SuperAdminTable from './components/SuperAdminTable';
import RemoveDeanModal from './components/RemoveDeanModal';

import { useManageSuperAdmins } from './hooks/useManageSuperAdmins';
import { defaultFilters, type SuperAdminFilters } from './types';
import type { SuperAdminListItem } from '@/types/admin.types';

const FACULTY_OPTIONS = [
  { value: '', label: 'Tümü' },
  { value: 'true', label: 'Fakültesi Var' },
  { value: 'false', label: 'Fakültesi Yok' },
];

export default function ManageSuperAdmins() {
  const [filters, setFilters] = useState<SuperAdminFilters>(defaultFilters);
  const [viewingSuperAdmin, setViewingSuperAdmin] = useState<SuperAdminListItem | null>(null);
  const [removingSuperAdmin, setRemovingSuperAdmin] = useState<SuperAdminListItem | null>(null);

  const { superAdmins, stats, isLoading, refetch } = useManageSuperAdmins({ filters });

  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();
  const containerVariants = safeStaggerVariants(reducedMotion);
  const itemVariants = safeStaggerItemVariants(reducedMotion);

  const handleView = (sa: SuperAdminListItem) => setViewingSuperAdmin(sa);
  const handleRemoveDean = (sa: SuperAdminListItem) => { setViewingSuperAdmin(null); setRemovingSuperAdmin(sa); };

  const hasFilters = filters.hasFaculty !== undefined;
  const clearFilters = () => setFilters({ search: filters.search, hasFaculty: undefined });

  if (isLoading && superAdmins.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Dekanlar yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Shield className="w-7 h-7 text-yellow-400" />
            Dekan Yönetimi
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            {stats.total} dekan • {stats.active} aktif • {stats.withFaculty} atanmış
          </p>
        </div>
        <Button variant="outline" onClick={() => refetch()} disabled={isLoading} className="border-white/20 text-white hover:bg-white/10">
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Yenile
        </Button>
      </motion.div>

      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-mtu-turquoise-400" />
            <span className="text-sm font-medium text-white">Filtreler</span>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="ml-auto text-mtu-gray-400 hover:text-white">
                <X className="w-4 h-4 mr-1" />Temizle
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-mtu-gray-400 mb-1 block">Ara</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
                <Input value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} placeholder="İsim veya e-posta ara..." className="pl-10" />
              </div>
            </div>
            <div>
              <label className="text-xs text-mtu-gray-400 mb-1 block">Fakülte Durumu</label>
              <Select value={filters.hasFaculty === undefined ? '' : filters.hasFaculty.toString()} onChange={(val) => setFilters({ ...filters, hasFaculty: val === '' ? undefined : val === 'true' })} options={FACULTY_OPTIONS} />
            </div>
          </div>
        </GlassCard>
      </motion.div>

      <motion.div variants={itemVariants}>
        <SuperAdminTable superAdmins={superAdmins} isLoading={isLoading} onView={handleView} onRemoveDean={handleRemoveDean} />
      </motion.div>

      {viewingSuperAdmin && (
        <Modal isOpen={true} onClose={() => setViewingSuperAdmin(null)} title="Dekan Detayları" size="md">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-yellow-500/20 flex items-center justify-center">
                <Shield className="w-8 h-8 text-yellow-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">{viewingSuperAdmin.firstName} {viewingSuperAdmin.lastName}</h3>
                <p className="text-mtu-gray-400">{viewingSuperAdmin.email}</p>
              </div>
            </div>
            <GlassCard variant="light" padding="md">
              <p className="text-mtu-gray-400 text-sm mb-1">Fakülte</p>
              <p className="text-white font-medium">{viewingSuperAdmin.facultyName || 'Atanmamış'}</p>
            </GlassCard>
            {viewingSuperAdmin.promotedDate && (
              <GlassCard variant="light" padding="md">
                <p className="text-mtu-gray-400 text-sm mb-1">Atanma Tarihi</p>
                <p className="text-white font-medium">{new Date(viewingSuperAdmin.promotedDate).toLocaleDateString('tr-TR')}</p>
              </GlassCard>
            )}
          </div>
        </Modal>
      )}

      <RemoveDeanModal superAdmin={removingSuperAdmin} onClose={() => setRemovingSuperAdmin(null)} onSuccess={() => refetch()} />
    </motion.div>
  );
}
