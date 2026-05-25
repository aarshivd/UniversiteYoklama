'use client';

import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronRight, BarChart2 } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import SessionDetailModal from './components/SessionDetailModal';

export default function TeacherSessionDetailPage() {
  const { courseId, sessionId } = useParams<{ courseId: string; sessionId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const id = Number(sessionId);
  const cId = Number(courseId);

  return (
    <div className="space-y-6">
      <nav aria-label="breadcrumb" className="flex items-center gap-1.5 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
        <Link
          to="/teacher/reports"
          className="flex items-center gap-1.5 hover:text-mtu-turquoise-600 dark:hover:text-mtu-turquoise-400 transition-colors"
        >
          <BarChart2 className="w-4 h-4" />
          <span>{t('report.myReports')}</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link
          to={`/teacher/reports/course/${cId}`}
          className="hover:text-mtu-turquoise-600 dark:hover:text-mtu-turquoise-400 transition-colors"
        >
          {t('common.details') || 'Ders Raporu'}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-mtu-navy-900 dark:text-white font-medium">
          {t('report.sessionDetails')}
        </span>
      </nav>

      <SessionDetailModal
        sessionId={id}
        onClose={() => navigate(`/teacher/reports/course/${cId}`)}
        pageMode
      />
    </div>
  );
}
