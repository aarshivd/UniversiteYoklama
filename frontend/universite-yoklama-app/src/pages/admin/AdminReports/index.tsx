'use client';


import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@/hooks/useTranslation';
import { GlassCard } from '@/components/molecules/GlassCard';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';

// Components
import ReportSummary from './components/ReportSummary';
import ReportFilters from './components/ReportFilters';
import AttendanceTrendChart from './components/AttendanceTrendChart';
import DepartmentInsightsPanel from './components/DepartmentInsightsPanel';
import CoursePerformanceTable from './components/CoursePerformanceTable';
import ExamOverviewTable from './components/ExamOverviewTable';
import type { ExamCourseSummary } from './components/ExamOverviewTable';
import CourseDetailModal from './components/CourseDetailModal';
import ExamCourseDetailModal from './components/ExamCourseDetailModal';
import ExamDetailModal from './components/ExamDetailModal';
import SessionDetailModal from './components/SessionDetailModal';
import ExportCenter from './components/ExportCenter';

// Hook
import { useAdminReports } from './hooks/useAdminReports';

// API
import { reportsApi } from '@/services/api';

// Types
import type { ReportFilters as FilterType } from './types';
import type { ExamAttendanceReport } from '@/types/report.types';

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

export default function AdminReports() {
  const { t } = useTranslation();
  // Filters state
  const [filters, setFilters] = useState<FilterType>({
    dateRange: 'month',
    startDate: undefined,
    endDate: undefined,
    courseId: undefined,
    riskLevel: undefined,
    searchText: undefined,
    courseType: undefined,
  });

  // Export modal state
  const [showExport, setShowExport] = useState(false);

  // Detail modal states
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [selectedExamCourse, setSelectedExamCourse] = useState<ExamCourseSummary | null>(null);
  const [selectedExam, setSelectedExam] = useState<ExamAttendanceReport | null>(null);

  // Fetch data
  const {
    coursesOverview,
    studentsAtRisk,
    riskBreakdown,
    trendData,
    summary,
    courses,
    isLoading,
    selectedSemesterId,
    setSelectedSemesterId,
  } = useAdminReports({ filters });

  // Fetch exam data for the selected semester
  const { data: examData = [], isLoading: isLoadingExams } = useQuery({
    queryKey: ['admin-exam-attendance', selectedSemesterId],
    queryFn: () => reportsApi.getExamAttendanceReport(selectedSemesterId!),
    enabled: !!selectedSemesterId,
    staleTime: 60 * 1000,
  });

  // Loading state
  if (isLoading && coursesOverview.length === 0) {

    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('common.loading')}</p>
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
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
              <BarChart3 className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            {t('admin.reports')}
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            {t('admin.reportsDesc')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <SemesterSelector
            value={selectedSemesterId}
            onChange={setSelectedSemesterId}
            showCurrentBadge
          />
          <Button
            variant="secondary"
            onClick={() => setShowExport(true)}
          >
            {t('common.export')}
          </Button>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <ReportFilters
          filters={filters}
          courses={courses}
          onChange={setFilters}
        />
      </motion.div>

      {/* Summary Stats */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <ReportSummary summary={{ ...summary, facultyName: summary.facultyName ?? '' }} />
        </GlassCard>
      </motion.div>

      {/* Charts — Full Width Stacked */}
      <motion.div variants={itemVariants}>
        <AttendanceTrendChart data={trendData} isLoading={isLoading} dateRange={filters.dateRange} />
      </motion.div>

      <motion.div variants={itemVariants}>
        <DepartmentInsightsPanel
          coursesOverview={coursesOverview}
          studentsAtRisk={studentsAtRisk}
          summary={{ ...summary, facultyName: summary.facultyName ?? '' }}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Course Performance Table */}
      <motion.div variants={itemVariants}>
        <CoursePerformanceTable
          courses={coursesOverview}
          isLoading={isLoading}
          onCourseSelect={setSelectedCourseId}
        />
      </motion.div>

      {/* Exam Overview Table */}
      <motion.div variants={itemVariants}>
        <ExamOverviewTable
          exams={examData}
          isLoading={isLoadingExams}
          onCourseExamSelect={setSelectedExamCourse}
        />
      </motion.div>

      {/* Export Modal */}
      <ExportCenter
        isOpen={showExport}
        onClose={() => setShowExport(false)}
        summary={{ ...summary, facultyName: summary.facultyName ?? '' }}
        coursesOverview={coursesOverview}
        studentsAtRisk={studentsAtRisk}
        riskBreakdown={riskBreakdown}
        semesterId={selectedSemesterId ?? undefined}
      />

      {/* Course Detail Modal */}
      {selectedCourseId !== null && (
        <CourseDetailModal
          courseId={selectedCourseId}
          courseName={coursesOverview.find(c => c.courseId === selectedCourseId)?.courseName ?? ''}
          courseCode={coursesOverview.find(c => c.courseId === selectedCourseId)?.courseCode ?? ''}
          onClose={() => setSelectedCourseId(null)}
          onSessionSelect={(sessionId) => setSelectedSessionId(sessionId)}
        />
      )}

      {/* Session Detail Modal */}
      {selectedSessionId !== null && (
        <SessionDetailModal
          sessionId={selectedSessionId}
          onClose={() => setSelectedSessionId(null)}
        />
      )}

      {/* Exam Course Detail Modal (Seviye 2) */}
      {selectedExamCourse !== null && (
        <ExamCourseDetailModal
          courseCode={selectedExamCourse.courseCode}
          courseName={selectedExamCourse.courseName}
          exams={selectedExamCourse.exams}
          onClose={() => setSelectedExamCourse(null)}
          onExamSelect={setSelectedExam}
        />
      )}

      {/* Exam Student Detail Modal (Seviye 3) */}
      {selectedExam !== null && (
        <ExamDetailModal
          exam={selectedExam}
          onClose={() => setSelectedExam(null)}
        />
      )}
    </motion.div>
  );
}
