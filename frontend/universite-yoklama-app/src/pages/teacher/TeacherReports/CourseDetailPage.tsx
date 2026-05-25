'use client';

import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronRight, BarChart2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/hooks/useTranslation';
import { reportsApi } from '@/services/api';
import CourseDetailModal from './components/CourseDetailModal';

export default function TeacherCourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();
  const id = Number(courseId);
  const teacherId = user?.id ?? 0;

  const { data: sessions } = useQuery({
    queryKey: ['teacher-course-sessions', teacherId, id],
    queryFn: () => reportsApi.getTeacherCourseSessions(teacherId, id),
    staleTime: 60 * 1000,
    enabled: !!teacherId && !!id,
  });

  const firstSession = sessions?.[0];
  const courseName = firstSession?.courseName ?? '';
  const courseCode = firstSession?.courseCode ?? '';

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
        <span className="text-mtu-navy-900 dark:text-white font-medium truncate">
          {courseName || t('common.details')}
        </span>
      </nav>

      <CourseDetailModal
        courseId={id}
        courseName={courseName}
        courseCode={courseCode}
        teacherId={teacherId}
        onClose={() => navigate('/teacher/reports')}
        onSessionSelect={(sessionId) => navigate(`/teacher/reports/course/${id}/session/${sessionId}`)}
        pageMode
      />
    </div>
  );
}
