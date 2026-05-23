'use client';

import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronRight, BarChart3 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@/hooks/useTranslation';
import { Spinner } from '@/components/atoms/Spinner';
import { reportsApi } from '@/services/api';
import { useSelectedSemester } from '@/hooks/useSemesters';
import ExamDetailModal from './components/ExamDetailModal';

export default function AdminExamDetailPage() {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { selectedSemesterId } = useSelectedSemester();
  const id = Number(examId);

  const { data: examList, isLoading } = useQuery({
    queryKey: ['admin-exam-attendance', selectedSemesterId],
    queryFn: () => reportsApi.getExamAttendanceReport(selectedSemesterId!),
    staleTime: 60 * 1000,
    enabled: !!selectedSemesterId && !!id,
  });

  const exam = examList?.find(e => e.examSessionId === id);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="space-y-6">
        <nav aria-label="breadcrumb" className="flex items-center gap-1.5 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
          <Link
            to="/admin/reports"
            className="flex items-center gap-1.5 hover:text-mtu-turquoise-600 dark:hover:text-mtu-turquoise-400 transition-colors"
          >
            <BarChart3 className="w-4 h-4" />
            <span>{t('admin.reports')}</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-mtu-navy-900 dark:text-white font-medium">{t('common.details')}</span>
        </nav>
        <div className="text-center py-16 text-mtu-gray-500 dark:text-mtu-gray-400">
          {t('common.noData')}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <nav aria-label="breadcrumb" className="flex items-center gap-1.5 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
        <Link
          to="/admin/reports"
          className="flex items-center gap-1.5 hover:text-mtu-turquoise-600 dark:hover:text-mtu-turquoise-400 transition-colors"
        >
          <BarChart3 className="w-4 h-4" />
          <span>{t('admin.reports')}</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-mtu-navy-900 dark:text-white font-medium">
          {exam.courseCode} — {exam.examTypeName}
        </span>
      </nav>

      <ExamDetailModal
        exam={exam}
        onClose={() => navigate('/admin/reports')}
        pageMode
      />
    </div>
  );
}
