import { getNow } from '@/utils/timeUtils';
'use client';



import { useState } from 'react';
import { motion } from 'framer-motion';
import { FileBarChart, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { toast } from '@/components/molecules/Toast';
import { useTranslation } from '@/hooks/useTranslation';
import * as XLSX from 'xlsx-js-style';
import { exportFacultyCompleteReportPDF } from '@/utils/pdfExport';
import { buildFacultyReportWorkbook } from '@/utils/excel/facultyReportExcel';
import { superAdminApi } from '@/services/api/superAdminApi';
import { handleApiError } from '@/utils/errorHandler';

import ReportSummary from './components/ReportSummary';
import ReportFilters from './components/ReportFilters';
import DepartmentComparisonChart from './components/DepartmentComparisonChart';
import CoursePerformanceTable from './components/CoursePerformanceTable';
import ExportButtons from './components/ExportButtons';

import { useFacultyReports } from './hooks/useFacultyReports';
import { defaultFilters, type ReportFilters as FilterType, type ExportFormat } from './types';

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
  const { t } = useTranslation();
  const [filters, setFilters] = useState<FilterType>(defaultFilters);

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


  const handleExport = async (format: ExportFormat) => {
    try {
      const [completeReport, studentsAtRisk] = await Promise.all([
        superAdminApi.getCompleteReport(),
        superAdminApi.getStudentsAtRisk(),
      ]);

      switch (format) {
        case 'pdf': {
          await exportFacultyCompleteReportPDF(completeReport, studentsAtRisk);
          toast.success(t('report.exportPdfSuccess'));
          break;
        }
        case 'excel': {
          const dateStr = getNow().toLocaleDateString('tr-TR').replace(/\./g, '-');
          const facultyName = completeReport.facultyName || overview?.facultyName || 'Fakülte';
          const wb = buildFacultyReportWorkbook(completeReport, studentsAtRisk, facultyName);
          XLSX.writeFile(wb, `MTU_Fakulte_Tam_Rapor_${dateStr}.xlsx`);
          toast.success(t('report.exportExcelSuccess'));
          break;
        }
      }
    } catch (error) {
      handleApiError(error);
      toast.error(t('report.exportError'));
    }
  };

  if (isLoading && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">{t('report.loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <GlassCard variant="light" padding="lg">
          <div className="text-center">
            <div className="mx-auto mb-4 w-fit p-3 rounded-xl bg-linear-to-br from-orange-100 to-orange-50 dark:from-orange-500/20 dark:to-orange-400/10 border border-orange-200/50 dark:border-orange-500/20">
              <AlertTriangle className="w-8 h-8 text-orange-600 dark:text-orange-400" />
            </div>
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
              {t('report.loadErrorTitle')}
            </h3>
            <p className="text-mtu-gray-600 dark:text-mtu-gray-400 mb-4">
              {t('report.loadErrorDesc')}
            </p>
            <Button onClick={() => refetch()} variant="primary">
              <RefreshCw className="w-4 h-4 mr-2" />
              {t('common.retry')}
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
      {}
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
                <FileBarChart className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
              </div>
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl font-bold text-white">{t('report.facultyReports')}</h1>
                  <Badge variant="primary">{t('report.departmentBadge', { count: summaryStats.totalDepartments })}</Badge>
                </div>
                <p className="text-mtu-gray-200 dark:text-mtu-gray-300 mt-1">
                  {overview?.facultyName || t('report.facultyFallback')} {t('report.detailedPerformanceAnalysis')}
                </p>
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <ReportSummary
          stats={summaryStats}
          topPerformers={topPerformers}
          bottomPerformers={bottomPerformers}
          isLoading={isLoading}
        />
      </motion.div>

      {}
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

      {}
      <motion.div variants={itemVariants}>
        <DepartmentComparisonChart
          data={departmentChartData}
          isLoading={isLoading}
        />
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <CoursePerformanceTable courses={courses} isLoading={isLoading} />
      </motion.div>
    </motion.div>
  );
}

