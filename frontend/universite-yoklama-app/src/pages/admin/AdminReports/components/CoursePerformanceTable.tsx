'use client';

import { BookOpen, Eye, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { DataTable, type Column } from '@/components/organisms/DataTable';
import type { AdminCourseOverview } from '@/types/report.types';
import { getAttendanceColor } from '@/utils/chartHelpers';

interface CoursePerformanceTableProps {
  courses: AdminCourseOverview[];
  isLoading?: boolean;
  onCourseSelect?: (courseId: number) => void;
}

const formatDate = (dateString?: string) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'short',
  });
};

export default function CoursePerformanceTable({
  courses,
  isLoading,
  onCourseSelect,
}: CoursePerformanceTableProps) {
  const { t } = useTranslation();
  const columns: Column<AdminCourseOverview>[] = [
    {
      id: 'course',
      header: t('admin.course'),
      accessor: 'courseCode',
      sortable: true,
      cell: (_val, row) => (
        <div className="flex items-center gap-3 py-1">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-mtu-turquoise-500 dark:text-mtu-turquoise-400 font-mono text-xs font-semibold shrink-0">
                {row.courseCode}
              </span>
              <Badge
                variant={row.courseType === 'Theoretical' ? 'navy' : row.courseType === 'Practical' ? 'orange' : 'gold'}
                size="xs"
              >
                {row.courseType === 'Theoretical' ? t('courses.theoretical') : row.courseType === 'Practical' ? t('courses.practical') : t('courses.mixed')}
              </Badge>
            </div>
            <p className="text-mtu-navy-900 dark:text-white font-medium text-sm truncate mt-0.5">
              {row.courseName}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 'teacherName',
      header: t('admin.teacher'),
      accessor: 'teacherName',
      sortable: true,
      width: '160px',
      cell: (_val, row) => (
        <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm truncate">{row.teacherName}</p>
      ),
    },
    {
      id: 'enrolledStudentsCount',
      header: t('admin.student'),
      accessor: 'enrolledStudentsCount',
      sortable: true,
      width: '90px',
      align: 'center',
      cell: (_val, row) => (
        <span className="text-mtu-navy-900 dark:text-white font-semibold text-sm">{row.enrolledStudentsCount}</span>
      ),
    },
    {
      id: 'sessions',
      header: t('admin.session'),
      accessor: 'completedSessionsCount',
      sortable: true,
      width: '120px',
      align: 'center',
      cell: (_val, row) => {
        const completed = row.completedSessionsCount;
        const planned = row.plannedTotalSessionsCount || row.totalSessionsCount;
        const pct = planned > 0 ? Math.round((completed / planned) * 100) : 0;
        return (
          <div className="flex flex-col items-center gap-1">
            <div className="text-sm">
              <span className="text-mtu-navy-900 dark:text-white font-bold">{completed}</span>
              <span className="text-mtu-gray-400 dark:text-mtu-gray-500 mx-0.5">/</span>
              <span className="text-mtu-gray-500 dark:text-mtu-gray-400">{planned}</span>
            </div>
            <div className="w-16 bg-mtu-navy-100/50 dark:bg-white/10 rounded-full h-1.5">
              <div
                className="bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600 h-1.5 rounded-full transition-all"
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      id: 'attendanceRate',
      header: t('admin.attendance'),
      accessor: 'attendanceRate',
      sortable: true,
      width: '120px',
      align: 'center',
      cell: (_val, row) => {
        const rate = row.attendanceRate ?? 0;
        return (
          <div className="flex items-center justify-center gap-2.5">
            <ProgressRing
              value={rate}
              size={36}
              strokeWidth={3}
              color={getAttendanceColor(rate)}
              showValue={false}
            />
            <span
              className="text-sm font-bold tabular-nums"
              style={{ color: getAttendanceColor(rate) }}
            >
              %{rate.toFixed(0)}
            </span>
          </div>
        );
      },
    },
    {
      id: 'studentsAtRisk',
      header: t('common.status'),
      accessor: 'studentsAtRisk',
      sortable: true,
      width: '130px',
      align: 'center',
      cell: (_val, row) => {
        if (row.studentsAtRisk > 0) {
          const variant = row.studentsAtRisk > 5 ? 'error' as const
            : row.studentsAtRisk > 2 ? 'warning' as const
            : 'orange' as const;
          return (
            <div className="flex items-center justify-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-mtu-orange-500 dark:text-mtu-orange-400 shrink-0" />
              <Badge variant={variant} size="sm">
                {row.studentsAtRisk} {t('admin.atRisk')}
              </Badge>
            </div>
          );
        }
        return (
          <div className="flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0" />
            <Badge variant="success" size="sm">
              {t('admin.successful')}
            </Badge>
          </div>
        );
      },
    },
    {
      id: 'lastSessionDate',
      header: t('admin.lastSession'),
      accessor: 'lastSessionDate',
      sortable: true,
      width: '110px',
      align: 'center',
      cell: (_val, row) => (
        <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
          {formatDate(row.lastSessionDate)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      accessor: () => null,
      width: '44px',
      align: 'center',
      cell: () => (
        <div className="p-1 rounded-md hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-turquoise-500/10 transition-colors">
          <Eye className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
        </div>
      ),
    },
  ];

  return (
    <GlassCard variant="strong" padding="none" className="overflow-hidden">
      {}
      <div className="px-5 py-4 border-b border-mtu-navy-100/50 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
            <BookOpen className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">{t('admin.coursePerformance')}</h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              {courses.length} {t('admin.course').toLowerCase()} — {t('admin.clickRowToView')}
            </p>
          </div>
        </div>
      </div>

      <DataTable<AdminCourseOverview>
        data={courses}
        columns={columns}
        rowKey="courseId"
        sortable
        defaultSort={{ column: 'attendanceRate', direction: 'asc' }}
        pagination={{
          page: 1,
          pageSize: 20,
          totalCount: courses.length,
          pageSizeOptions: [10, 20, 50],
        }}
        onRowClick={(row) => onCourseSelect?.(row.courseId)}
        isLoading={isLoading}
        emptyTitle={t('admin.noCourseFound')}
        emptyDescription={t('admin.noCourseMatchingFilter')}
        variant="glass"
        rowClassName="cursor-pointer hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/5 transition-all duration-300 border-l-2 border-l-transparent hover:border-l-mtu-turquoise-400/50"
      />
    </GlassCard>
  );
}

