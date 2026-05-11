'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { BookOpen, Eye } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { DataTable, type Column } from '@/components/organisms/DataTable';
import type { AdminCourseOverview } from '@/types/report.types';
import { getAttendanceColor, getCourseTypeConfig } from '../types';

interface CourseAttendanceTableProps {
  courses: AdminCourseOverview[];
  isLoading?: boolean;
  onCourseSelect?: (courseId: number) => void;
}

export default function CourseAttendanceTable({
  courses,
  isLoading,
  onCourseSelect,
}: CourseAttendanceTableProps) {
  const { t } = useTranslation();
  const columns: Column<AdminCourseOverview>[] = [
    {
      id: 'courseCode',
      header: 'Ders Kodu',
      accessor: 'courseCode',
      sortable: true,
      width: '110px',
      cell: (_val, row) => (
        <span className="text-mtu-turquoise-500 dark:text-mtu-turquoise-400 font-mono text-sm font-semibold">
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
      id: 'courseType',
      header: 'Tip',
      accessor: 'courseType',
      sortable: true,
      width: '100px',
      align: 'center',
      cell: (_val, row) => {
  
        const config = getCourseTypeConfig(row.courseType);
        return (
          <Badge variant={config.badgeVariant} size="sm">
            {config.label}
          </Badge>
        );
      },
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
      id: 'enrolledStudentsCount',
      header: 'Öğrenci',
      accessor: 'enrolledStudentsCount',
      sortable: true,
      width: '80px',
      align: 'center',
      cell: (_val, row) => (
        <span className="text-mtu-navy-800 dark:text-mtu-gray-100 font-semibold">{row.enrolledStudentsCount}</span>
      ),
    },
    {
      id: 'attendanceRate',
      header: 'Katılım',
      accessor: 'attendanceRate',
      sortable: true,
      width: '120px',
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
              className="text-sm font-bold"
              style={{ color: getAttendanceColor(rate) }}
            >
              %{rate.toFixed(0)}
            </span>
          </div>
        );
      },
    },
    {
      id: 'totalSessionsCount',
      header: 'Oturum',
      accessor: 'completedSessionsCount',
      sortable: true,
      width: '110px',
      align: 'center',
      cell: (_val, row) => {
  
        const completed = row.completedSessionsCount;
        const planned = row.plannedTotalSessionsCount || row.totalSessionsCount;
        const pct = planned > 0 ? Math.round((completed / planned) * 100) : 0;
        return (
          <div className="text-center">
            <div>
              <span className="text-mtu-navy-900 dark:text-white font-semibold">{completed}</span>
              <span className="text-mtu-gray-400">/{planned}</span>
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
      id: 'studentsAtRisk',
      header: 'Risk',
      accessor: 'studentsAtRisk',
      sortable: true,
      width: '80px',
      align: 'center',
      cell: (_val, row) => {
  
        if (row.studentsAtRisk > 0) {
          return (
            <Badge
              variant={row.studentsAtRisk > 5 ? 'error' : row.studentsAtRisk > 2 ? 'warning' : 'default'}
              size="sm"
            >
              {row.studentsAtRisk}
            </Badge>
          );
        }
        return (
          <Badge variant="success" size="sm">—</Badge>
        );
      },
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
      <div className="p-4 border-b border-mtu-turquoise-100/60 dark:border-mtu-turquoise-500/10 bg-linear-to-r from-mtu-turquoise-50/40 to-transparent dark:from-mtu-turquoise-500/5 dark:to-transparent">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-500 to-mtu-turquoise-600 shadow-md shadow-mtu-turquoise-500/20">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-bold">{t('admin.courseList')}</h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              <span className="text-mtu-turquoise-500 font-semibold">{courses.length}</span> ders — oturumları görüntülemek için satıra tıklayın
            </p>
          </div>
        </div>
      </div>

      <DataTable<AdminCourseOverview>
        data={courses}
        columns={columns}
        rowKey="courseId"
        sortable
        defaultSort={{ column: 'courseName', direction: 'asc' }}
        pagination={{
          page: 1,
          pageSize: 20,
          totalCount: courses.length,
          pageSizeOptions: [10, 20, 50],
        }}
        onRowClick={(row) => onCourseSelect?.(row.courseId)}
        isLoading={isLoading}
        emptyTitle="Ders bulunamadı"
        emptyDescription="Seçili dönemde ders kaydı bulunmamaktadır."
        variant="glass"
        rowClassName={(row) => {
  
          const rate = row.attendanceRate ?? 0;
          const borderColor = rate >= 80
            ? 'border-l-emerald-400/60'
            : rate >= 60
              ? 'border-l-amber-400/60'
              : 'border-l-red-400/60';
          return `cursor-pointer hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/5 transition-all duration-300 border-l-3 ${borderColor}`;
        }}
      />
    </GlassCard>
  );
}

