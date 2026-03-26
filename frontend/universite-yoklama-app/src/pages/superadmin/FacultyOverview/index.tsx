'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY OVERVIEW PAGE
// Glassmorphism faculty summary for SuperAdmin, dual-theme
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Building } from 'lucide-react';
import { superAdminApi } from '@/services/api';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';

// Components
import FacultyStatsCard from './components/FacultyStatsCard';
import DepartmentList from './components/DepartmentList';
import TopCoursesTable from './components/TopCoursesTable';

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

export default function FacultyOverview() {
  // Fakülte genel özeti
  const {
    data: overview,
    isLoading: overviewLoading,
  } = useQuery({
    queryKey: ['superadmin', 'overview'],
    queryFn: () => superAdminApi.getOverviewReport(),
    staleTime: 60000,
  });

  // Ders raporları
  const {
    data: courses,
    isLoading: coursesLoading,
  } = useQuery({
    queryKey: ['superadmin', 'courses-report'],
    queryFn: () => superAdminApi.getCoursesReport(),
    staleTime: 60000,
  });

  const isLoading = overviewLoading || coursesLoading;

  // Loading state
  if (isLoading && !overview) {
  
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">Fakülte bilgileri yükleniyor...</p>
        </div>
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
                <Building className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
              </div>
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl font-bold text-white">Fakülte Özeti</h1>
                  {overview && (
                    <Badge variant="primary">{overview.totalDepartments} bölüm</Badge>
                  )}
                </div>
                <p className="text-mtu-gray-200 dark:text-mtu-gray-300 mt-1">
                  Fakültenizin detaylı istatistikleri ve performans analizi
                </p>
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Faculty Stats Card */}
      <motion.div variants={itemVariants}>
        <FacultyStatsCard overview={overview} isLoading={overviewLoading} />
      </motion.div>

      {/* Department List */}
      <motion.div variants={itemVariants}>
        <DepartmentList
          departments={overview?.departmentSummaries}
          isLoading={overviewLoading}
        />
      </motion.div>

      {/* Top/Bottom Courses */}
      <motion.div variants={itemVariants}>
        <TopCoursesTable courses={courses} isLoading={coursesLoading} />
      </motion.div>
    </motion.div>
  );
}
