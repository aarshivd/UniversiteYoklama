'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// PROMOTE TEACHERS PAGE
// Teacher to Admin promotion management (SuperAdmin)
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, RefreshCw, Users, Building2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { StatCard } from '@/components/molecules/StatCard';

// Components
import PromotableTeachersList from './components/PromotableTeachersList';
import TeacherFilters from './components/TeacherFilters';
import PromoteModal from './components/PromoteModal';

// Hook & Types
import { usePromoteTeachers } from './hooks/usePromoteTeachers';
import { defaultFilters, type TeacherFilters as FilterType } from './types';
import type { FacultyTeacher } from '@/types/admin.types';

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

export default function PromoteTeachers() {
  // Filters state
  const [filters, setFilters] = useState<FilterType>(defaultFilters);

  // Modal state
  const [promotingTeacher, setPromotingTeacher] = useState<FacultyTeacher | null>(null);

  // Fetch data
  const {
    teachers,
    departments,
    departmentsWithoutAdvisor,
    stats,
    isLoading,
    error,
    refetch,
  } = usePromoteTeachers({ filters });

  // Handlers
  const handlePromote = (teacher: FacultyTeacher) => {
    setPromotingTeacher(teacher);
  };

  // Loading state
  if (isLoading && teachers.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Öğretmenler yükleniyor...</p>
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
              Öğretmenler yüklenirken bir hata oluştu. Lütfen tekrar deneyin.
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
            <UserPlus className="w-7 h-7 text-green-400" />
            Öğretmen Yükseltme
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Öğretmenleri bölüm danışmanı olarak atayın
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

      {/* Stats */}
      <motion.div variants={itemVariants}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard
            title="Yükseltilebilir"
            value={stats.totalPromotable}
            icon={Users}
            variant="turquoise"
            subtitle="Öğretmen"
          />
          <StatCard
            title="Toplam Bölüm"
            value={departments.length}
            icon={Building2}
            variant="turquoise"
            subtitle="Fakültede"
          />
          <StatCard
            title="Boş Pozisyon"
            value={departmentsWithoutAdvisor.length}
            icon={UserPlus}
            variant="gold"
            subtitle="Danışman bekliyor"
          />
        </div>
      </motion.div>

      {/* Info Banner */}
      {departmentsWithoutAdvisor.length > 0 && (
        <motion.div variants={itemVariants}>
          <GlassCard
            variant="light"
            padding="md"
            className="border border-yellow-500/30 bg-yellow-500/10"
          >
            <div className="flex items-center gap-3">
              <Building2 className="w-5 h-5 text-yellow-500 flex-shrink-0" />
              <p className="text-mtu-gray-300 text-sm">
                <strong className="text-white">{departmentsWithoutAdvisor.length} bölüm</strong> danışman ataması bekliyor:{' '}
                {departmentsWithoutAdvisor.slice(0, 3).map((d) => d.name).join(', ')}
                {departmentsWithoutAdvisor.length > 3 && ` ve ${departmentsWithoutAdvisor.length - 3} bölüm daha`}
              </p>
            </div>
          </GlassCard>
        </motion.div>
      )}

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <TeacherFilters
          filters={filters}
          onChange={setFilters}
          departments={departments}
        />
      </motion.div>

      {/* Teachers List */}
      <motion.div variants={itemVariants}>
        <PromotableTeachersList
          teachers={teachers}
          isLoading={isLoading}
          onPromote={handlePromote}
        />
      </motion.div>

      {/* Promote Modal */}
      <PromoteModal
        teacher={promotingTeacher}
        departmentsWithoutAdvisor={departmentsWithoutAdvisor}
        onClose={() => setPromotingTeacher(null)}
        onSuccess={() => refetch()}
      />
    </motion.div>
  );
}
