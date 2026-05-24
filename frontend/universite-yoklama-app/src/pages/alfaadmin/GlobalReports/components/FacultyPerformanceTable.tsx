'use client';



import { Building2 } from 'lucide-react';
import { DataTable } from '@/components/organisms/DataTable';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import { useTranslation } from '@/hooks/useTranslation';
import type { FacultyAttendanceSummary } from '@/types/admin.types';
import { getAttendanceVariant } from '../types';
import type { Column } from '@/components/organisms/DataTable';

interface FacultyPerformanceTableProps {
  faculties: FacultyAttendanceSummary[];
  isLoading?: boolean;
}

export default function FacultyPerformanceTable({ faculties, isLoading }: FacultyPerformanceTableProps) {
  const { t } = useTranslation();

  const columns: Column<FacultyAttendanceSummary>[] = [
    {
      id: 'facultyName',
      header: t('report.facultyFallback'),
      accessor: 'facultyName',
      sortable: true,
      cell: (_value, row) => (
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <Building2 className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <div className="min-w-0">
            <p className="text-mtu-navy-900 dark:text-white font-medium truncate">{row.facultyName || row.facultyCode || t('report.unnamedFaculty')}</p>
            {row.deanName && (
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                {t('report.dean')}: {row.deanName}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'departmentCount',
      header: t('auth.department'),
      accessor: 'departmentCount',
      sortable: true,
      align: 'center',
      cell: (_value, row) => (
        <Badge variant="info" size="sm">{row.departmentCount}</Badge>
      ),
    },
    {
      id: 'courseCount',
      header: t('courses.title'),
      accessor: 'courseCount',
      sortable: true,
      align: 'center',
      cell: (_value, row) => (
        <Badge variant="warning" size="sm">{row.courseCount}</Badge>
      ),
    },
    {
      id: 'totalSessions',
      header: t('report.sessionLabel'),
      accessor: 'totalSessions',
      sortable: true,
      align: 'center',
      cell: (_value, row) => (
        <Badge variant="primary" size="sm">{row.totalSessions}</Badge>
      ),
    },
    {
      id: 'attendanceRate',
      header: t('report.attendanceColumn'),
      accessor: 'attendanceRate',
      sortable: true,
      cell: (_value, row) => {

        const variant = getAttendanceVariant(row.attendanceRate);
        const colorMap = { success: 'success', warning: 'warning', danger: 'error' } as const;
        return (
          <div className="w-full max-w-[140px]">
            <ProgressBar
              value={row.attendanceRate}
              size="sm"
              color={colorMap[variant]}
              showPercentage
            />
          </div>
        );
      },
    },
    {
      id: 'studentsAtRisk',
      header: t('common.status'),
      accessor: 'studentsAtRisk',
      sortable: true,
      align: 'center',
      cell: (_value, row) => {

        if (row.studentsAtRisk === 0) {
          return <Badge variant="success" size="sm">{t('report.allOk')}</Badge>;
        }
        return (
          <Badge
            variant={row.studentsAtRisk > 5 ? 'error' : 'warning'}
            size="sm"
          >
            {t('report.absentStudentsBadge', { count: row.studentsAtRisk })}
          </Badge>
        );
      },
    },
  ];

  return (
    <GlassCard variant="default" padding="md">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg bg-gradient-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
          <Building2 className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-400" />
        </div>
        <div className="flex items-center gap-3">
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">{t('report.facultyPerformanceTitle')}</h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              {t('report.facultyPerformanceDesc')}
            </p>
          </div>
          {faculties.length > 0 && (
            <Badge variant="primary" size="sm">{t('report.facultyBadge', { count: faculties.length })}</Badge>
          )}
        </div>
      </div>

      <DataTable<FacultyAttendanceSummary>
        data={faculties}
        columns={columns}
        isLoading={isLoading}
        emptyTitle={t('report.noFacultyData')}
        emptyDescription={t('report.noFacultyDataDesc')}
        variant="glass"
        sortable
        pagination={{
          page: 1,
          pageSize: 10,
          totalCount: faculties.length,
        }}
        defaultSort={{ column: 'attendanceRate', direction: 'desc' }}
      />
    </GlassCard>
  );
}

