'use client';

import { BookOpen, Eye } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { DataTable, type Column } from '@/components/organisms/DataTable';
import type { AdminCourseOverview } from '@/types/report.types';
import { CHART_COLORS } from '../types';

interface CoursePerformanceTableProps {
  courses: AdminCourseOverview[];
  isLoading?: boolean;
  onCourseSelect?: (courseId: number) => void;
}

const getAttendanceColor = (rate: number) => {
  if (rate >= 80) return CHART_COLORS.success;
  if (rate >= 60) return CHART_COLORS.warning;
  return CHART_COLORS.danger;
};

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
  const columns: Column<AdminCourseOverview>[] = [
    {
      id: 'courseCode',
      header: 'Ders Kodu',
      accessor: 'courseCode',
      sortable: true,
      width: '100px',
      cell: (_val, row) => (
        <span className="text-mtu-turquoise-400 font-mono text-sm font-medium">
          {row.courseCode}
        </span>
      ),
    },
    {
      id: 'courseName',
      header: 'Ders Adı',
      accessor: 'courseName',
      sortable: true,
      cell: (_val, row) => (
        <p className="text-mtu-navy-900 dark:text-white font-medium truncate">{row.courseName}</p>
      ),
    },
    {
      id: 'teacherName',
      header: 'Öğretmen',
      accessor: 'teacherName',
      sortable: true,
      width: '150px',
      cell: (_val, row) => (
        <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm truncate">{row.teacherName}</p>
      ),
    },
    {
      id: 'courseType',
      header: 'Tip',
      accessor: 'courseType',
      sortable: true,
      width: '90px',
      align: 'center',
      cell: (_val, row) => {
        const typeLabel = row.courseType === 'Theoretical' ? 'Teorik' :
                         row.courseType === 'Practical' ? 'Uygulama' : 'Karma';
        const typeVariant = row.courseType === 'Theoretical' ? 'info' as const :
                           row.courseType === 'Practical' ? 'warning' as const : 'secondary' as const;
        return (
          <Badge variant={typeVariant} size="sm">
            {typeLabel}
          </Badge>
        );
      },
    },
    {
      id: 'enrolledStudentsCount',
      header: 'Öğrenci',
      accessor: 'enrolledStudentsCount',
      sortable: true,
      width: '80px',
      align: 'center',
      cell: (_val, row) => (
        <span className="text-mtu-navy-900 dark:text-white font-medium">{row.enrolledStudentsCount}</span>
      ),
    },
    {
      id: 'totalSessionsCount',
      header: 'Oturum',
      accessor: 'completedSessionsCount',
      sortable: true,
      width: '100px',
      align: 'center',
      cell: (_val, row) => {
        const completed = row.completedSessionsCount;
        const planned = row.plannedTotalSessionsCount || row.totalSessionsCount;
        const pct = planned > 0 ? Math.round((completed / planned) * 100) : 0;
        return (
          <div className="text-center">
            <div>
              <span className="text-mtu-navy-900 dark:text-white font-semibold">{completed}</span>
              <span className="text-mtu-gray-500">/{planned}</span>
            </div>
            <div className="w-full bg-mtu-navy-100/50 dark:bg-white/10 rounded-full h-1 mt-1">
              <div
                className="bg-mtu-turquoise-500 h-1 rounded-full transition-all"
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      id: 'attendanceRate',
      header: 'Katılım',
      accessor: 'attendanceRate',
      sortable: true,
      width: '110px',
      align: 'center',
      cell: (_val, row) => {
        const rate = row.attendanceRate ?? 0;
        return (
          <div className="flex items-center justify-center gap-2">
            <ProgressRing
              value={rate}
              size={32}
              strokeWidth={3}
              color={getAttendanceColor(rate)}
              showValue={false}
            />
            <span
              className="text-sm font-semibold"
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
      header: 'Risk',
      accessor: 'studentsAtRisk',
      sortable: true,
      width: '100px',
      align: 'center',
      cell: (_val, row) => {
        if (row.studentsAtRisk > 0) {
          return (
            <Badge
              variant={row.studentsAtRisk > 5 ? 'error' : row.studentsAtRisk > 2 ? 'warning' : 'default'}
              size="sm"
            >
              {row.studentsAtRisk} risk
            </Badge>
          );
        }
        return (
          <Badge variant="success" size="sm">
            Yok
          </Badge>
        );
      },
    },
    {
      id: 'lastSessionDate',
      header: 'Son Oturum',
      accessor: 'lastSessionDate',
      sortable: true,
      width: '100px',
      align: 'center',
      cell: (_val, row) => (
        <span className="text-sm text-mtu-gray-400">
          {formatDate(row.lastSessionDate)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      accessor: () => null,
      width: '40px',
      align: 'center',
      cell: () => (
        <Eye className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
      ),
    },
  ];

  return (
    <GlassCard variant="strong" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-mtu-navy-100/50 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
            <BookOpen className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Ders Performansı</h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              {courses.length} ders — satıra tıklayarak detay görüntüleyin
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
        emptyTitle="Ders bulunamadı"
        emptyDescription="Filtrelerinize uygun ders kaydı bulunmamaktadır."
        variant="glass"
        rowClassName="cursor-pointer hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/5 transition-all duration-300 border-l-2 border-l-transparent hover:border-l-mtu-turquoise-400/50"
      />
    </GlassCard>
  );
}
