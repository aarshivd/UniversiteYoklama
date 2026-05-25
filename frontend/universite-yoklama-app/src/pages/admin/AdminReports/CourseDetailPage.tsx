'use client';

import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronRight, BarChart3 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@/hooks/useTranslation';
import { reportsApi } from '@/services/api';
import CourseDetailModal from './components/CourseDetailModal';

export default function AdminCourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const id = Number(courseId);

  const { data: sessions } = useQuery({
    queryKey: ['admin-course-sessions', id],
    queryFn: () => reportsApi.getAdminCourseSessions(id),
    staleTime: 60 * 1000,
    enabled: !!id,
  });

  const courseName = sessions?.[0]?.courseName ?? '';
  const courseCode = '';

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
        <span className="text-mtu-navy-900 dark:text-white font-medium truncate">
          {courseName || t('common.details')}
        </span>
      </nav>

      <CourseDetailModal
        courseId={id}
        courseName={courseName}
        courseCode={courseCode}
        onClose={() => navigate('/admin/reports')}
        onSessionSelect={(sessionId) => navigate(`/admin/reports/course/${id}/session/${sessionId}`)}
        pageMode
      />
    </div>
  );
}
