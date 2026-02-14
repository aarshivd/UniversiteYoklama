'use client';

import { motion } from 'framer-motion';
import { BarChart3, RefreshCw, FileText, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from '@/components/molecules/GlassCard';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { EmptyState } from '@/components/molecules/EmptyState';

// Local components
import ReportSummary from './components/ReportSummary';
import CourseReportCard from './components/CourseReportCard';
import AttendanceChart from './components/AttendanceChart';
import MonthlyTrend from './components/MonthlyTrend';

// Local hook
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

  // Loading state
  if (isLoading && courseReports.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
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
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Oluştu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Tekrar Dene
          </Button>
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
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <BarChart3 className="w-7 h-7 text-mtu-turquoise-400" />
            Devam Raporlarım
          </h1>
          <p className="text-mtu-gray-400">
            {user?.firstName} {user?.lastName} - {user?.studentNumber}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <SemesterSelector
            value={selectedSemesterId}
            onChange={setSelectedSemesterId}
            showCurrentBadge
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
            className="border-white/20 text-white hover:bg-white/10"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Yenile
          </Button>
        </div>
      </motion.div>

      {/* Summary Stats */}
      <motion.div variants={itemVariants}>
        <ReportSummary summary={summary} isLoading={isLoading} />
      </motion.div>

      {/* Risk Alert */}
      {(summary?.riskCourses ?? 0) > 0 && (
        <motion.div variants={itemVariants}>
          <div
            role="alert"
            aria-live="polite"
            className="p-4 rounded-xl bg-red-500/10 border border-red-500/30"
          >
            <div className="flex gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-400 mb-1">
                  Dikkat: {summary?.riskCourses ?? 0} Riskli Ders
                </p>
                <p className="text-xs text-mtu-gray-400">
                  Devamsızlık sınırına yaklaştığınız dersler bulunuyor. Bu derslere düzenli katılım sağlamanız önerilir.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Charts Section */}
      <motion.div variants={itemVariants}>
        <MonthlyTrend
          courseReports={courseReports}
          overallRate={summary?.overallAttendanceRate ?? 0}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Course Comparison Chart */}
      {comparisonData.length > 0 && (
        <motion.div variants={itemVariants}>
          <AttendanceChart data={comparisonData} isLoading={isLoading} />
        </motion.div>
      )}

      {/* Course Reports Section */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md" className="mb-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">
              Ders Detayları
            </h2>
            <span className="text-sm text-mtu-gray-400">
              {courseReports.length} ders
            </span>
          </div>
        </GlassCard>

        {courseReports.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Ders Raporu Bulunamadı"
            description="Henüz görüntülenecek ders raporu bulunmuyor."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {courseReports.map((course) => (
              <motion.div key={course.courseId} variants={itemVariants}>
                <CourseReportCard course={course} />
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Loading overlay */}
      {isLoading && courseReports.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
        >
          <RefreshCw className="w-4 h-4 animate-spin" />
          Güncelleniyor...
        </motion.div>
      )}
    </motion.div>
  );
}
