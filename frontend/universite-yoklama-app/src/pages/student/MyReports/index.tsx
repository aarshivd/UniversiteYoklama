'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, FileText, AlertTriangle, XCircle, LayoutGrid, Table2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/hooks/useTranslation';
import { GlassCard } from '@/components/molecules/GlassCard';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { Spinner } from '@/components/atoms/Spinner';
import { EmptyState } from '@/components/molecules/EmptyState';
import { Button } from '@/components/atoms/Button';

import ReportSummary from './components/ReportSummary';
import CourseReportCard from './components/CourseReportCard';
import AttendanceChart from './components/AttendanceChart';
import MonthlyTrend from './components/MonthlyTrend';
import AllCoursesOverview from './components/AllCoursesOverview';

import { useStudentReports } from './hooks/useStudentReports';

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

export default function MyReports() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'cards' | 'overview'>('cards');

  const {
    courseReports,
    summary,
    comparisonData,
    selectedSemesterId,
    setSelectedSemesterId,
    isLoading,
    error,
    refetch,
  } = useStudentReports(user?.id);

  if (isLoading && courseReports.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('report.loading')}
          </p>
        </div>
      </div>
    );
  }

  if (error && courseReports.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-100 dark:bg-mtu-orange-500/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-mtu-orange-600 dark:text-mtu-orange-400" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            {t('report.errorTitle')}
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            {t('report.errorTryAgain')}
          </Button>
        </div>
      </div>
    );
  }

  const failedCourses = summary?.failedCourses ?? 0;
  const riskOnlyCourses = (summary?.riskCourses ?? 0) - failedCourses;

  return (
    <div className="relative min-h-full">
      {}
      <div className="pointer-events-none fixed inset-0 -z-10 dark:hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-br from-mtu-navy-50/70 via-white to-mtu-turquoise-50/50" />
        <div className="absolute top-0 right-0 w-[500px] h-[350px] rounded-full bg-mtu-turquoise-100/25 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[300px] rounded-full bg-mtu-navy-100/20 blur-3xl" />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        {}
        <motion.div variants={itemVariants}>
          <GlassCard variant="gradient" padding="lg" shadow="lg">
            <div className="relative overflow-hidden">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-mtu-turquoise-400/20 rounded-full blur-3xl" />
              <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-mtu-gold-400/15 rounded-full blur-3xl" />
              <div className="absolute top-1/2 right-1/4 w-28 h-28 bg-mtu-orange-500/15 rounded-full blur-3xl -translate-y-1/2" />

              <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-2.5 rounded-xl bg-gradient-to-br from-mtu-navy-600 to-mtu-turquoise-600 shadow-lg shadow-mtu-turquoise-500/20">
                    <BarChart3 className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-white">
                      {t('report.myAttendance')}
                    </h1>
                    <p className="text-mtu-gray-300 dark:text-mtu-gray-400 mt-0.5">
                      {user?.firstName} {user?.lastName} - {user?.studentNumber}
                    </p>
                  </div>
                </div>

                <SemesterSelector
                  value={selectedSemesterId}
                  onChange={setSelectedSemesterId}
                  showCurrentBadge
                />
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {}
        <motion.div variants={itemVariants}>
          <ReportSummary summary={summary} isLoading={isLoading} />
        </motion.div>

        {}
        {failedCourses > 0 && (
          <motion.div variants={itemVariants}>
            <div
              role="alert"
              aria-live="assertive"
              className="p-4 rounded-xl bg-mtu-orange-50/80 dark:bg-mtu-orange-500/10 border border-mtu-orange-300 dark:border-mtu-orange-500/30"
            >
              <div className="flex gap-3">
                <XCircle className="w-5 h-5 text-mtu-orange-700 dark:text-mtu-orange-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-mtu-orange-700 dark:text-mtu-orange-400 mb-1">
                    {t('report.failedByAbsence', { count: failedCourses })}
                  </p>
                  <p className="text-xs text-mtu-orange-600/80 dark:text-mtu-orange-400/70">
                    {t('report.failedByAbsenceDesc')}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {}
        {riskOnlyCourses > 0 && (
          <motion.div variants={itemVariants}>
            <div
              role="alert"
              aria-live="polite"
              className="p-4 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-300 dark:border-mtu-gold-500/30"
            >
              <div className="flex gap-3">
                <AlertTriangle className="w-5 h-5 text-mtu-gold-700 dark:text-mtu-gold-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-mtu-gold-700 dark:text-mtu-gold-400 mb-1">
                    {t('report.nearLimit', { count: riskOnlyCourses })}
                  </p>
                  <p className="text-xs text-mtu-gold-600/80 dark:text-mtu-gold-400/70">
                    {t('report.nearLimitDesc')}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {}
        <motion.div variants={itemVariants}>
          <MonthlyTrend
            courseReports={courseReports}
            overallRate={summary?.overallAttendanceRate ?? 0}
            isLoading={isLoading}
          />
        </motion.div>

        {}
        {comparisonData.length > 0 && (
          <motion.div variants={itemVariants}>
            <AttendanceChart data={comparisonData} isLoading={isLoading} />
          </motion.div>
        )}

        {}
        <motion.div variants={itemVariants}>
          <GlassCard variant="default" padding="none" className="mb-4 overflow-hidden border border-mtu-navy-100/50 dark:border-white/10">
            <div className="px-5 py-3 flex items-center justify-between bg-gradient-to-r from-mtu-turquoise-50/60 via-mtu-turquoise-50/20 to-transparent dark:from-mtu-turquoise-500/10 dark:via-transparent dark:to-transparent border-b border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/10">
              <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
                {t('report.courseDetails')}
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mr-2">
                  {t('report.courseCount', { count: courseReports.length })}
                </span>
                <div className="flex items-center rounded-lg overflow-hidden border border-mtu-navy-100/50 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setActiveTab('cards')}
                    aria-pressed={activeTab === 'cards'}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                      activeTab === 'cards'
                        ? 'bg-mtu-turquoise-500 text-white'
                        : 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:bg-mtu-navy-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    {t('report.courseCards')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('overview')}
                    aria-pressed={activeTab === 'overview'}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                      activeTab === 'overview'
                        ? 'bg-mtu-turquoise-500 text-white'
                        : 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:bg-mtu-navy-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                    {t('report.overviewTab')}
                  </button>
                </div>
              </div>
            </div>
          </GlassCard>

          {courseReports.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={t('report.emptyTitle')}
              description={t('report.empty')}
            />
          ) : activeTab === 'cards' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {courseReports.map((course) => (
                <motion.div key={course.courseId} variants={itemVariants}>
                  <CourseReportCard course={course} />
                </motion.div>
              ))}
            </div>
          ) : (
            <AllCoursesOverview courses={courseReports} />
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}

