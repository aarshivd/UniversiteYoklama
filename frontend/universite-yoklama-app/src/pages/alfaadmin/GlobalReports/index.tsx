'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// ÜNİVERSİTE YOKLAMA RAPORU — University-wide attendance reports for Rektör
// Attendance-only data · Working PDF/CSV export · Glassmorphism · Dual-theme
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileBarChart,
  Download,
  Filter,
  X,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { MultiSelect } from '@/components/atoms/Select';
import { Badge } from '@/components/atoms/Badge';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeStaggerVariants, safeStaggerItemVariants } from '@/utils/motion';

import { useGlobalReports } from './hooks/useGlobalReports';
import { defaultFilters, type ReportFilters } from './types';

import ReportKPIGrid from './components/ReportKPIGrid';
import FacultyComparisonChart from './components/FacultyComparisonChart';
import SessionDistributionChart from './components/SessionDistributionChart';
import FacultyPerformanceTable from './components/FacultyPerformanceTable';
import CoursePerformanceSection from './components/CoursePerformanceSection';
import UniversityRiskPanel from './components/UniversityRiskPanel';
import SystemHealthFooter from './components/SystemHealthFooter';
import ExportCenterModal from './components/ExportCenterModal';

export default function GlobalReports() {
  const [filters, setFilters] = useState<ReportFilters>(defaultFilters);
  const [exportOpen, setExportOpen] = useState(false);

  const reducedMotion = usePrefersReducedMotion();
  const containerVariants = safeStaggerVariants(reducedMotion);
  const itemVariants = safeStaggerItemVariants(reducedMotion);

  const {
    overview,
    faculties,
    facultyOptions,
    coursesReport,
    studentsAtRisk,
    statistics,
    summaryStats,
    facultyChartData,
    sessionDistributionData,
    topCourses,
    bottomCourses,
    riskByFaculty,
    isLoading,
    hasError,
    refetch,
  } = useGlobalReports({ filters });

  const facultySelectOptions = (facultyOptions || []).map((f) => ({
    value: f.id,
    label: f.name || f.code || 'İsimsiz Fakülte',
  }));

  // ── Error State ─────────────────────────────────────────────────────────
  if (hasError) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <GlassCard variant="light" padding="lg" className="max-w-md">
          <div className="text-center">
            <AlertTriangle className="w-12 h-12 text-mtu-orange-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
              Veriler Yüklenemedi
            </h3>
            <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">
              Raporlar yüklenirken bir hata oluştu. Lütfen tekrar deneyin.
            </p>
            <Button onClick={() => refetch()}>Tekrar Dene</Button>
          </div>
        </GlassCard>
      </div>
    );
  }

  // ── Loading State ───────────────────────────────────────────────────────
  if (isLoading && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" aria-live="polite">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">Raporlar yükleniyor...</p>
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
      {/* ── 1. Gradient Header ──────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg">
          <div className="relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-mtu-turquoise-400/20 rounded-full blur-3xl" />
            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-mtu-gold-400/15 rounded-full blur-3xl" />
            <div className="absolute top-1/2 right-1/4 w-28 h-28 bg-mtu-orange-500/15 rounded-full blur-3xl -translate-y-1/2" />

            <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
                  <FileBarChart className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
                </div>
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-2xl font-bold text-white">Üniversite Yoklama Raporu</h1>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <Badge variant="primary" size="sm">{summaryStats.totalSessions} oturum</Badge>
                    <Badge variant="warning" size="sm">{summaryStats.totalFaculties} fakülte</Badge>
                    <Badge variant="success" size="sm">{summaryStats.totalCourses} ders</Badge>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Button
                  variant="glass"
                  onClick={() => setExportOpen(true)}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Dışa Aktar
                </Button>
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* ── 2. KPI Grid (5 attendance cards) ───────────────────────────── */}
      <motion.div variants={itemVariants}>
        <ReportKPIGrid stats={summaryStats} isLoading={isLoading && !overview} />
      </motion.div>

      {/* ── 3. Filters ─────────────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="default" padding="md">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10">
              <Filter className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">Filtreler</span>
            {filters.facultyIds.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFilters(defaultFilters)}
                className="ml-auto text-mtu-gray-500 hover:text-mtu-navy-900 dark:text-mtu-gray-400 dark:hover:text-white"
              >
                <X className="w-4 h-4 mr-1" />
                Temizle
              </Button>
            )}
          </div>
          <MultiSelect
            label="Fakülte Seçimi"
            placeholder="Fakülte seçiniz..."
            value={filters.facultyIds}
            onChange={(vals) => {
  
              const numericVals = vals.map((v) => (typeof v === 'number' ? v : parseInt(String(v), 10)));
              setFilters({ ...filters, facultyIds: numericVals });
            }}
            options={facultySelectOptions}
            variant="glass-light"
            selectedLabel={(count) => `${count} fakülte seçildi`}
            searchable
          />
        </GlassCard>
      </motion.div>

      {/* ── 4. Two-Column Charts ────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <FacultyComparisonChart data={facultyChartData} isLoading={isLoading} />
          <SessionDistributionChart
            data={sessionDistributionData}
            isLoading={isLoading}
          />
        </div>
      </motion.div>

      {/* ── 5. Faculty Performance Table ─────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <FacultyPerformanceTable faculties={faculties} isLoading={isLoading} />
      </motion.div>

      {/* ── 6. Course Performance (Top 5 / Bottom 5) ────────────────────── */}
      <motion.div variants={itemVariants}>
        <CoursePerformanceSection
          topCourses={topCourses}
          bottomCourses={bottomCourses}
          isLoading={isLoading}
        />
      </motion.div>

      {/* ── 7. Risk Analysis Panel ───────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <UniversityRiskPanel
          riskByFaculty={riskByFaculty}
          studentsAtRisk={studentsAtRisk}
          isLoading={isLoading}
        />
      </motion.div>

      {/* ── 8. System Health Footer ──────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <SystemHealthFooter statistics={statistics} isLoading={isLoading} />
      </motion.div>

      {/* ── Export Modal ─────────────────────────────────────────────────── */}
      <ExportCenterModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        summaryStats={summaryStats}
        faculties={faculties}
        coursesReport={coursesReport}
        studentsAtRisk={studentsAtRisk}
      />
    </motion.div>
  );
}
