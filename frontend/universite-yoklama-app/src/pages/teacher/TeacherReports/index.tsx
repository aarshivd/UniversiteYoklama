'use client';

import { motion } from 'framer-motion';
import { RefreshCw, BarChart2, ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';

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

export default function TeacherReports() {
  const { user } = useAuth();

  const {
    summary,
    courseReports,
    comparisonData,
    trendData,
    riskData,
    courses,
    filters,
    setFilters,
    isLoading,
    error,
    refetch,
  } = useTeacherReports(user?.id);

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
            <BarChart2 className="w-7 h-7 text-mtu-turquoise-400" />
            Raporlarım
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Derslerinizin katılım ve performans raporları
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Period Filter */}
          <div className="relative">
            <select
              value={filters.period}
              onChange={(e) => setFilters({ ...filters, period: e.target.value as any })}
              className="h-10 px-4 pr-10 rounded-lg bg-white/5 border border-white/10 text-white text-sm appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
            >
              {periodOptions.map(option => (
                <option key={option.value} value={option.value} className="bg-mtu-navy-800">
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 pointer-events-none" />
          </div>
          <Button
            variant="outline"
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
        <ReportSummary summary={summary} />
      </motion.div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Course Comparison Chart */}
        <motion.div variants={itemVariants}>
          <GlassCard variant="light" padding="lg">
            <h3 className="text-lg font-semibold text-white mb-4">
              Ders Karşılaştırması
            </h3>
            <CourseComparisonChart data={comparisonData} />
          </GlassCard>
        </motion.div>

        {/* Attendance Trend Chart */}
        <motion.div variants={itemVariants}>
          <GlassCard variant="light" padding="lg">
            <h3 className="text-lg font-semibold text-white mb-4">
              Aylık Katılım Trendi
            </h3>
            <AttendanceTrendChart data={trendData} />
          </GlassCard>
        </motion.div>
      </div>

      {/* Risk Analysis */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="lg">
          <h3 className="text-lg font-semibold text-white mb-4">
            Risk Analizi
          </h3>
          <RiskAnalysis data={riskData} />
        </GlassCard>
      </motion.div>

      {/* Course Reports */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">
            Ders Detayları
          </h3>
          {/* Course Filter */}
          <div className="relative">
            <select
              value={filters.courseId || ''}
              onChange={(e) => setFilters({
                ...filters,
                courseId: e.target.value ? parseInt(e.target.value) : null,
              })}
              className="h-9 px-3 pr-8 rounded-lg bg-white/5 border border-white/10 text-white text-sm appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
            >
              <option value="" className="bg-mtu-navy-800">Tüm Dersler</option>
              {courses.map(course => (
                <option key={course.id} value={course.id} className="bg-mtu-navy-800">
                  {course.courseCode}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 pointer-events-none" />
          </div>
        </div>

        <div className="space-y-4">
          {courseReports.length === 0 ? (
            <GlassCard variant="light" padding="lg">
              <div className="text-center py-8">
                <BarChart2 className="w-12 h-12 text-mtu-gray-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">Rapor Bulunamadı</h3>
                <p className="text-mtu-gray-400">
                  Seçili kriterlere uygun rapor bulunmuyor
                </p>
              </div>
            </GlassCard>
          ) : (
            courseReports.map((course, index) => (
              <CourseReportCard key={course.courseId} course={course} index={index} />
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
