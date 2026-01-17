'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY OVERVIEW PAGE
// Detailed faculty summary for SuperAdmin
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Building, RefreshCw } from 'lucide-react';
import { superAdminApi } from '@/services/api';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';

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
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ['superadmin', 'overview'],
    queryFn: () => superAdminApi.getOverviewReport(),
    staleTime: 60000,
  });

  // Ders raporları
  const {
    data: courses,
    isLoading: coursesLoading,
    refetch: refetchCourses,
  } = useQuery({
    queryKey: ['superadmin', 'courses-report'],
    queryFn: () => superAdminApi.getCoursesReport(),
    staleTime: 60000,
  });

  const isLoading = overviewLoading || coursesLoading;

  const refetch = () => {
    refetchOverview();
    refetchCourses();
  };

  // Loading state
  if (isLoading && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Fakülte bilgileri yükleniyor...</p>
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
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Building className="w-7 h-7 text-mtu-turquoise-400" />
            Fakülte Özeti
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Fakültenizin detaylı istatistikleri ve performans analizi
          </p>
        </div>
        <Button
          variant="outline"
          onClick={refetch}
          disabled={isLoading}
          className="border-white/20 text-white hover:bg-white/10"
        >
          <RefreshCw
            className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`}
          />
          Yenile
        </Button>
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
