'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY REPORTS PAGE
// Glassmorphism redesign with gradient header, colorful stats, dual-theme
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FileBarChart, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { toast } from '@/components/molecules/Toast';
import { exportDashboardSummaryPDF } from '@/utils/pdfExport';
import { downloadFile } from '@/utils/formatters';
import { handleApiError } from '@/utils/errorHandler';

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
    error,
    refetch,
  } = useFacultyReports({ filters });

  // Export handler
  const handleExport = async (format: ExportFormat) => {
    try {
      const reportData = {
        title: 'Fakülte Raporları',
        subtitle: filters.departmentId
          ? departments.find(d => d.departmentId === filters.departmentId)?.departmentName || 'Seçili Bölüm'
          : 'Tüm Bölümler',
        generatedBy: 'Super Admin',
        generatedAt: new Date().toLocaleDateString('tr-TR'),
        stats: [
          { label: 'Toplam Bölüm', value: summaryStats.totalDepartments.toString() },
          { label: 'Toplam Ders', value: summaryStats.totalCourses.toString() },
          { label: 'Toplam Öğrenci', value: summaryStats.totalStudents.toString() },
          { label: 'Toplam Öğretmen', value: summaryStats.totalTeachers.toString() },
          { label: 'Genel Katılım', value: `%${summaryStats.overallAttendanceRate.toFixed(1)}` },
          { label: 'Riskli Öğrenci', value: summaryStats.totalStudentsAtRisk.toString() },
        ],
        courses: courses.slice(0, 20).map(c => ({
          courseName: c.courseName,
          courseCode: c.courseCode,
          attendanceRate: c.attendanceRate,
          totalStudents: c.studentCount,
        })),
      };

      switch (format) {
        case 'pdf': {
          await exportDashboardSummaryPDF(reportData);
          toast.success('PDF raporu başarıyla indirildi');
          break;
        }
        case 'csv': {
          const headers = ['Ders Kodu', 'Ders Adı', 'Öğretmen', 'Bölüm', 'Öğrenci', 'Oturum', 'Riskli', 'Katılım (%)'];
          const rows = courses.map(c => [
            c.courseCode,
            `"${c.courseName}"`,
            `"${c.teacherName}"`,
            `"${c.departmentName}"`,
            c.studentCount,
            c.totalSessions,
            c.studentsAtRisk,
            c.attendanceRate.toFixed(1),
          ]);
          const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
          downloadFile(csv, 'fakulte-raporu.csv', 'text/csv');
          toast.success('CSV dosyası başarıyla indirildi');
          break;
        }
        case 'excel': {
          toast.info('Excel export özelliği yakında eklenecek');
          break;
        }
      }
    } catch (error) {
      handleApiError(error);
      toast.error('Rapor dışa aktarılırken hata oluştu');
    }
  };

  // Loading state
  if (isLoading && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">Raporlar yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="p-6">
        <GlassCard variant="light" padding="lg">
          <div className="text-center">
            <div className="mx-auto mb-4 w-fit p-3 rounded-xl bg-linear-to-br from-orange-100 to-orange-50 dark:from-orange-500/20 dark:to-orange-400/10 border border-orange-200/50 dark:border-orange-500/20">
              <AlertTriangle className="w-8 h-8 text-orange-600 dark:text-orange-400" />
            </div>
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
              Raporlar Yüklenemedi
            </h3>
            <p className="text-mtu-gray-600 dark:text-mtu-gray-400 mb-4">
              Veriler yüklenirken bir hata oluştu. Lütfen tekrar deneyin.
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
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
                <FileBarChart className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
              </div>
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl font-bold text-white">Fakülte Raporları</h1>
                  <Badge variant="primary">{summaryStats.totalDepartments} bölüm</Badge>
                </div>
                <p className="text-mtu-gray-200 dark:text-mtu-gray-300 mt-1">
                  {overview?.facultyName || 'Fakülte'} detaylı performans analizi
                </p>
              </div>
            </div>
          </div>
        </GlassCard>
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
