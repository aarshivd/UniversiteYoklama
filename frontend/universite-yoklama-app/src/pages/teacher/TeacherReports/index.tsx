'use client';


import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { RefreshCw, BarChart2, LayoutGrid, Grid3x3 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { Select } from '@/components/atoms/Select';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { useTranslation } from '@/hooks/useTranslation';

import ReportSummary from './components/ReportSummary';
import CourseComparisonChart from './components/CourseComparisonChart';
import AttendanceTrendChart from './components/AttendanceTrendChart';
import RiskAnalysis from './components/RiskAnalysis';
import CourseReportCard from './components/CourseReportCard';
import StudentCourseMatrix from './components/StudentCourseMatrix';
import { useTeacherReports } from './hooks/useTeacherReports';

import { periodOptions } from './types';
import type { ReportFilters } from './types';

export default function TeacherReports() {
  const { user } = useAuth();
  const reducedMotion = usePrefersReducedMotion();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [courseViewMode, setCourseViewMode] = useState<'cards' | 'matrix'>('cards');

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

  const containerVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
      };

  const itemVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

  if (isLoading && courseReports.length === 0) {
  
    return (
      <div className="flex items-center justify-center min-h-[60vh]" aria-live="polite">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" aria-hidden="true" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('report.loading')}
          </p>
        </div>
      </div>
    );
  }

  if (error && courseReports.length === 0) {
  
    return (
      <div className="flex items-center justify-center min-h-[60vh]" role="alert">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-100/80 dark:bg-mtu-orange-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-mtu-orange-600 dark:text-mtu-orange-400" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            {t('report.errorTitle')}
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
            {t('common.retry')}
          </Button>
        </div>
      </div>
    );
  }

  const periodSelectOptions = periodOptions.map(opt => ({
    value: opt.value,
    label: opt.label,
  }));

  const courseSelectOptions = [
    { value: '', label: t('report.allCourses') },
    ...courses.map(c => ({ value: c.id.toString(), label: `${c.courseCode} - ${c.courseName}` })),
  ];


  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-2 sm:gap-3">
            <BarChart2 className="w-6 h-6 sm:w-7 sm:h-7 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('report.myReports')}</span>
          </h1>
          <p className="text-xs sm:text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            {t('report.reportsDesc')}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
          {/* Dönem Seçimi */}
          <SemesterSelector
            value={selectedSemesterId}
            onChange={setSelectedSemesterId}
            showCurrentBadge
          />
          {/* Periyot Seçimi */}
          <Select
            options={periodSelectOptions}
            value={filters.period}
            onChange={(value) => setFilters({ ...filters, period: value as ReportFilters['period'] })}
            variant="glass-light"
            size="md"
            placeholder={t('report.periodSelect')}
            className="w-full sm:w-40"
          />
        </div>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <ReportSummary summary={summary} isLoading={isLoading} reducedMotion={reducedMotion} />
      </motion.div>

      {}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {}
        <motion.div variants={itemVariants}>
          <GlassCard variant="light" padding="lg" className="border border-mtu-turquoise-200/20 dark:border-mtu-turquoise-500/10">
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-4">
              {t('report.courseComparison')}
            </h3>
            <CourseComparisonChart data={comparisonData} isLoading={isLoading} reducedMotion={reducedMotion} />
          </GlassCard>
        </motion.div>

        {}
        <motion.div variants={itemVariants}>
          <GlassCard variant="light" padding="lg" className="border border-mtu-turquoise-200/20 dark:border-mtu-turquoise-500/10">
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-4">
              {t('report.monthlyTrend')}
            </h3>
            <AttendanceTrendChart data={trendData} isLoading={isLoading} reducedMotion={reducedMotion} />
          </GlassCard>
        </motion.div>
      </div>

      {}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="lg" className="border border-mtu-orange-200/20 dark:border-mtu-orange-500/10">
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-4">
            {t('report.riskAnalysis')}
          </h3>
          <RiskAnalysis data={riskData} isLoading={isLoading} reducedMotion={reducedMotion} />
        </GlassCard>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mb-4">
          <h3 className="text-base sm:text-lg font-semibold text-mtu-navy-900 dark:text-white shrink-0">
            {t('report.courseDetails')}
          </h3>
          <div className="flex items-center gap-2 flex-1">
            <Select
              options={courseSelectOptions}
              value={filters.courseId?.toString() || ''}
              onChange={(value) => setFilters({
                ...filters,
                courseId: value ? Number.parseInt(value as string, 10) : null,
              })}
              variant="glass-light"
              size="sm"
              placeholder={t('report.selectCourse')}
              clearable
              searchable
              className="flex-1 sm:max-w-64"
            />
            <div className="flex items-center rounded-lg overflow-hidden border border-mtu-navy-100/50 dark:border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => setCourseViewMode('cards')}
                aria-pressed={courseViewMode === 'cards'}
                title="Kart Görünümü"
                className={`p-2 transition-colors ${
                  courseViewMode === 'cards'
                    ? 'bg-mtu-turquoise-500 text-white'
                    : 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:bg-mtu-navy-50 dark:hover:bg-white/5'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCourseViewMode('matrix')}
                aria-pressed={courseViewMode === 'matrix'}
                title="Matris Görünümü"
                className={`p-2 transition-colors ${
                  courseViewMode === 'matrix'
                    ? 'bg-mtu-turquoise-500 text-white'
                    : 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:bg-mtu-navy-50 dark:hover:bg-white/5'
                }`}
              >
                <Grid3x3 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {courseReports.length === 0 ? (
          <GlassCard variant="light" padding="lg">
            <div className="text-center py-8">
              <BarChart2 className="w-12 h-12 text-mtu-gray-500 dark:text-mtu-gray-400 mx-auto mb-4" aria-hidden="true" />
              <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">{t('report.notFound')}</h3>
              <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
                {t('report.notFoundDesc')}
              </p>
            </div>
          </GlassCard>
        ) : courseViewMode === 'matrix' ? (
          <StudentCourseMatrix courses={courseReports} isLoading={isLoading} />
        ) : (
          <div className="space-y-4">
            {courseReports.map((course, index) => (
              <CourseReportCard
                key={course.courseId}
                course={course}
                index={index}
                reducedMotion={reducedMotion}
                onCourseClick={(courseId) => navigate(`/teacher/reports/course/${courseId}`)}
              />
            ))}
          </div>
        )}
      </motion.div>

    </motion.div>
  );
}

