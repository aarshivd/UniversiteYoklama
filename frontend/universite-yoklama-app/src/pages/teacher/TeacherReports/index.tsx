'use client';

import { motion } from 'framer-motion';
import { RefreshCw, BarChart2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';
import { GlassCard } from '@/components/molecules/GlassCard';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { Select } from '@/components/atoms/Select';

// Components
import ReportSummary from './components/ReportSummary';
import CourseComparisonChart from './components/CourseComparisonChart';
import AttendanceTrendChart from './components/AttendanceTrendChart';
import RiskAnalysis from './components/RiskAnalysis';
import CourseReportCard from './components/CourseReportCard';

// Hook
import { useTeacherReports } from './hooks/useTeacherReports';

// Types
import { periodOptions } from './types';
import type { ReportFilters } from './types';

export default function TeacherReports() {
  const { user } = useAuth();
  const reducedMotion = usePrefersReducedMotion();

  const {
    summary,
    courseReports,
    comparisonData,
    trendData,
    riskData,
    courses,
    filters,
    setFilters,
    selectedSemesterId,
    setSelectedSemesterId,
    isLoading,
    error,
    refetch,
  } = useTeacherReports(user?.id);

  // Animation variants - conditional based on reducedMotion
  const containerVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
      };

  const itemVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

  // Loading state
  if (isLoading && courseReports.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" aria-live="polite">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" aria-hidden="true" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Raporlar yükleniyor...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && courseReports.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" role="alert">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Oluştu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
            Tekrar Dene
          </Button>
        </div>
      </div>
    );
  }

  // Period options for Select component
  const periodSelectOptions = periodOptions.map(opt => ({
    value: opt.value,
    label: opt.label,
  }));

  // Course options for Select component
  const courseSelectOptions = [
    { value: '', label: 'Tüm Dersler' },
    ...courses.map(c => ({ value: c.id.toString(), label: `${c.courseCode} - ${c.courseName}` })),
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <BarChart2 className="w-7 h-7 text-mtu-turquoise-400" aria-hidden="true" />
            Raporlarım
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Derslerinizin katılım ve performans raporları
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Semester Selector */}
          <SemesterSelector
            value={selectedSemesterId}
            onChange={setSelectedSemesterId}
            showCurrentBadge
          />
          {/* Period Filter */}
          <Select
            options={periodSelectOptions}
            value={filters.period}
            onChange={(value) => setFilters({ ...filters, period: value as ReportFilters['period'] })}
            variant="glass"
            size="md"
            placeholder="Dönem Seç"
            className="w-36"
          />
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
            className="border-white/20 text-white hover:bg-white/10"
          >
            <RefreshCw className={cn('w-4 h-4 mr-2', isLoading && 'animate-spin')} aria-hidden="true" />
            Yenile
          </Button>
        </div>
      </motion.div>

      {/* Summary Stats */}
      <motion.div variants={itemVariants}>
        <ReportSummary summary={summary} isLoading={isLoading} reducedMotion={reducedMotion} />
      </motion.div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Course Comparison Chart */}
        <motion.div variants={itemVariants}>
          <GlassCard variant="light" padding="lg">
            <h3 className="text-lg font-semibold text-white mb-4">
              Ders Karşılaştırması
            </h3>
            <CourseComparisonChart data={comparisonData} isLoading={isLoading} reducedMotion={reducedMotion} />
          </GlassCard>
        </motion.div>

        {/* Attendance Trend Chart */}
        <motion.div variants={itemVariants}>
          <GlassCard variant="light" padding="lg">
            <h3 className="text-lg font-semibold text-white mb-4">
              Aylık Katılım Trendi
            </h3>
            <AttendanceTrendChart data={trendData} isLoading={isLoading} reducedMotion={reducedMotion} />
          </GlassCard>
        </motion.div>
      </div>

      {/* Risk Analysis */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="lg">
          <h3 className="text-lg font-semibold text-white mb-4">
            Risk Analizi
          </h3>
          <RiskAnalysis data={riskData} isLoading={isLoading} reducedMotion={reducedMotion} />
        </GlassCard>
      </motion.div>

      {/* Course Reports */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">
            Ders Detayları
          </h3>
          {/* Course Filter */}
          <Select
            options={courseSelectOptions}
            value={filters.courseId?.toString() || ''}
            onChange={(value) => setFilters({
              ...filters,
              courseId: value ? Number.parseInt(value as string, 10) : null,
            })}
            variant="glass"
            size="sm"
            placeholder="Ders Seç"
            clearable
            className="w-40"
          />
        </div>

        <div className="space-y-4">
          {courseReports.length === 0 ? (
            <GlassCard variant="light" padding="lg">
              <div className="text-center py-8">
                <BarChart2 className="w-12 h-12 text-mtu-gray-500 mx-auto mb-4" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-white mb-2">Rapor Bulunamadı</h3>
                <p className="text-mtu-gray-400">
                  Seçili kriterlere uygun rapor bulunmuyor
                </p>
              </div>
            </GlassCard>
          ) : (
            courseReports.map((course, index) => (
              <CourseReportCard
                key={course.courseId}
                course={course}
                index={index}
                reducedMotion={reducedMotion}
              />
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
