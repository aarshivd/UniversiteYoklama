'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY REPORTS PAGE
// Detailed faculty reports for SuperAdmin
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FileBarChart, RefreshCw } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';

// Components
import ReportSummary from './components/ReportSummary';
import ReportFilters from './components/ReportFilters';
import DepartmentComparisonChart from './components/DepartmentComparisonChart';
import CoursePerformanceTable from './components/CoursePerformanceTable';
import ExportButtons from './components/ExportButtons';

// Hook & Types
import { useFacultyReports } from './hooks/useFacultyReports';
import { defaultFilters, type ReportFilters as FilterType, type ExportFormat } from './types';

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

export default function FacultyReports() {
  // Filters state
  const [filters, setFilters] = useState<FilterType>(defaultFilters);

  // Fetch data
  const {
    overview,
    departments,
    courses,
    departmentChartData,
    summaryStats,
    topPerformers,
    bottomPerformers,
    isLoading,
    refetch,
  } = useFacultyReports({ filters });

  // Export handler
  const handleExport = (format: ExportFormat) => {
    // In a real app, this would trigger a download
    console.log(`Exporting as ${format}...`);
  };

  // Loading state
  if (isLoading && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Raporlar yükleniyor...</p>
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
            <FileBarChart className="w-7 h-7 text-mtu-turquoise-400" />
            Fakülte Raporları
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            {overview?.facultyName || 'Fakülte'} detaylı performans analizi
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

      {/* Summary Stats */}
      <motion.div variants={itemVariants}>
        <ReportSummary
          stats={summaryStats}
          topPerformers={topPerformers}
          bottomPerformers={bottomPerformers}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Filters & Export Row */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ReportFilters
            filters={filters}
            onChange={setFilters}
            departments={departments}
          />
        </div>
        <div>
          <ExportButtons onExport={handleExport} isLoading={isLoading} />
        </div>
      </motion.div>

      {/* Department Comparison Chart */}
      <motion.div variants={itemVariants}>
        <DepartmentComparisonChart
          data={departmentChartData}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Course Performance Table */}
      <motion.div variants={itemVariants}>
        <CoursePerformanceTable courses={courses} isLoading={isLoading} />
      </motion.div>
    </motion.div>
  );
}
