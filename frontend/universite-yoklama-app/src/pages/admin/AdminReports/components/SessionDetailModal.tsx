import { getNow } from '@/utils/timeUtils';
'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, MapPin, Clock, CheckCircle, XCircle, AlertCircle, FileText } from 'lucide-react';
import * as XLSX from 'xlsx-js-style';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { DataTable, type Column } from '@/components/organisms/DataTable';
import { reportsApi } from '@/services/api';
import { createStyledSheet } from '@/utils/excelExport';
import type { SessionStudentAttendanceItem } from '@/types/report.types';
import { CHART_COLORS } from '../types';

type ExcuseFilter = 'all' | 'excused' | 'non-excused';

interface SessionDetailModalProps {
  sessionId: number;
  onClose: () => void;
  pageMode?: boolean;
}

const getAttendanceColor = (rate: number) => {
  if (rate >= 80) return CHART_COLORS.success;
  if (rate >= 60) return CHART_COLORS.warning;
  return CHART_COLORS.danger;
};

const getStatusBadge = (student: SessionStudentAttendanceItem, t: (key: string) => string) => {
  if (student.isPresent && student.isLocationValid) {
    return <Badge variant="success" size="sm">{t('attendance.present')}</Badge>;
  }
  if (student.isPresent && !student.isLocationValid) {
    return <Badge variant="warning" size="sm">{t('attendance.outsideClass')}</Badge>;
  }
  if (student.isExcused) {
    return <Badge variant="default" size="sm">{t('attendance.excused')}</Badge>;
  }
  return <Badge variant="error" size="sm">{t('attendance.absent')}</Badge>;
};

export default function SessionDetailModal({
  sessionId,
  onClose,
  pageMode = false,
}: SessionDetailModalProps) {
  const { t } = useTranslation();
  const [excuseFilter, setExcuseFilter] = useState<ExcuseFilter>('all');
  const { data: report, isLoading } = useQuery({
    queryKey: ['admin-session-details', sessionId],
    queryFn: () => reportsApi.getAdminSessionAttendanceDetails(sessionId),
    staleTime: 60 * 1000,
  });

  const filteredStudents = useMemo(() => {
    if (!report?.studentAttendances) return [];
    if (excuseFilter === 'excused') return report.studentAttendances.filter(s => s.isExcused);
    if (excuseFilter === 'non-excused') return report.studentAttendances.filter(s => !s.isExcused);
    return report.studentAttendances;
  }, [report?.studentAttendances, excuseFilter]);

  const columns: Column<SessionStudentAttendanceItem>[] = [
    {
      id: 'studentNumber',
      header: t('admin.studentNumber'),
      accessor: 'studentNumber',
      sortable: true,
      width: '110px',
      cell: (_val, row) => (
        <span className="text-mtu-turquoise-400 font-mono text-sm">{row.studentNumber}</span>
      ),
    },
    {
      id: 'studentName',
      header: t('admin.studentName'),
      accessor: 'studentName',
      sortable: true,
      cell: (_val, row) => (
        <span className="text-mtu-navy-900 dark:text-white text-sm">{row.studentName}</span>
      ),
    },
    {
      id: 'status',
      header: t('common.status'),
      accessor: 'attendanceStatus',
      sortable: true,
      width: '110px',
      align: 'center',
      cell: (_val, row) => getStatusBadge(row, t),
    },
    {
      id: 'attendanceTime',
      header: t('common.time'),
      accessor: 'attendanceTime',
      sortable: true,
      width: '80px',
      align: 'center',
      cell: (_val, row) => {
        if (!row.attendanceTime) return <span className="text-mtu-gray-500">-</span>;
        return (
          <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
            {new Date(row.attendanceTime).toLocaleTimeString('tr-TR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        );
      },
    },
    {
      id: 'location',
      header: t('admin.location'),
      accessor: 'isLocationValid',
      width: '80px',
      align: 'center',
      cell: (_val, row) => {
        if (!row.isPresent) return <span className="text-mtu-gray-500">-</span>;
        return row.isLocationValid ? (
          <CheckCircle className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 mx-auto" />
        ) : (
          <XCircle className="w-4 h-4 text-mtu-orange-500 dark:text-mtu-orange-400 mx-auto" />
        );
      },
    },
    {
      id: 'distance',
      header: t('admin.distance'),
      accessor: 'distanceFromClassroom',
      sortable: true,
      width: '80px',
      align: 'center',
      cell: (_val, row) => {
        if (row.distanceFromClassroom == null || !row.isPresent) {
          return <span className="text-mtu-gray-500">-</span>;
        }
        return (
          <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
            {row.distanceFromClassroom < 1000
              ? `${Math.round(row.distanceFromClassroom)}m`
              : `${(row.distanceFromClassroom / 1000).toFixed(1)}km`}
          </span>
        );
      },
    },
    {
      id: 'excuse',
      header: t('admin.excuse'),
      accessor: 'isExcused',
      width: '80px',
      align: 'center',
      cell: (_val, row) => {
        if (!row.isExcused) return <span className="text-mtu-gray-500">-</span>;
        return (
          <span title={row.excuseReason ?? ''}>
            <Badge variant="default" size="sm">
              {row.excuseStatus === 'Approved' ? t('common.approved') : t('common.pending')}
            </Badge>
          </span>
        );
      },
    },
    {
      id: 'ipAddress',
      header: t('attendance.ipAddress'),
      accessor: 'ipAddress',
      width: '130px',
      cell: (_val, row) => (
        <span
          className="font-mono text-[10px] text-mtu-gray-500"
          title={row.userAgent ?? undefined}
        >
          {row.ipAddress ?? '-'}
        </span>
      ),
    },
  ];

  const handleExportExcel = () => {
    if (!report) return;
    const dateStr = getNow().toLocaleDateString('tr-TR').replace(/\./g, '-');
    const sessionDateStr = new Date(report.sessionDate).toLocaleDateString('tr-TR').replace(/\./g, '-');
    const headers = ['#', t('admin.studentNumber'), t('admin.studentName'), t('common.status'), t('admin.attendanceTime'), t('admin.location'), t('admin.distanceInMeters'), t('admin.excused'), t('admin.excuseReason'), t('attendance.ipAddress'), t('attendance.userAgent')];
    const data = report.studentAttendances.map((s, i) => [
      i + 1,
      s.studentNumber,
      s.studentName,
      s.isPresent && s.isLocationValid ? t('attendance.present') :
        s.isPresent && !s.isLocationValid ? t('attendance.outsideClass') :
          s.isExcused ? t('attendance.excused') : t('attendance.absent'),
      s.attendanceTime
        ? new Date(s.attendanceTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
        : '-',
      s.isPresent ? (s.isLocationValid ? t('admin.valid') : t('admin.invalid')) : '-',
      s.distanceFromClassroom != null ? Math.round(s.distanceFromClassroom) : '-',
      s.isExcused ? t('common.yes') : t('common.no'),
      s.excuseReason ?? '-',
      s.ipAddress ?? '-',
      s.userAgent ?? '-',
    ] as (string | number)[]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, createStyledSheet({
      title: `${report.courseCode} — ${t('admin.sessionAttendanceDetail')}`,
      subtitle: `${new Date(report.sessionDate).toLocaleDateString('tr-TR')} | ${report.startTime}-${report.endTime}`,
      headers,
      data,
      percentCols: [],
    }), t('admin.students'));
    XLSX.writeFile(wb, `${t('admin.session')}_${report.courseCode}_${sessionDateStr}_${dateStr}.xlsx`);
  };

  const sessionDate = report ? new Date(report.sessionDate).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }) : '';

  const modalTitle = report
    ? `${report.courseCode} - ${sessionDate}`
    : 'Oturum Detayı';

  const content = isLoading ? (
    <div className="flex items-center justify-center py-12">
      <Spinner size="lg" />
    </div>
  ) : report ? (
    <div className="space-y-4">
      <GlassCard variant="light" padding="sm" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-mtu-turquoise-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.title')}</p>
              <p className="text-sm text-mtu-navy-900 dark:text-white truncate">{report.courseName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-mtu-turquoise-400 shrink-0" />
            <div>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('common.time')}</p>
              <p className="text-sm text-mtu-navy-900 dark:text-white">{report.startTime} - {report.endTime}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-mtu-turquoise-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.classroom')}</p>
              <p className="text-sm text-mtu-navy-900 dark:text-white truncate">{report.classroomName} - {report.buildingName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-mtu-turquoise-400 shrink-0" />
            <div>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.courseType')}</p>
              <Badge variant={report.sessionType === 'Theoretical' ? 'info' : report.sessionType === 'Practical' ? 'warning' : 'error'} size="sm">
                {report.sessionType === 'Theoretical' ? t('courses.theoretical') : report.sessionType === 'Practical' ? t('courses.practical') : report.sessionType === 'Midterm' ? t('exam.midterm') : report.sessionType === 'Final' ? t('exam.final') : report.sessionType === 'Makeup' ? t('exam.makeup') : report.sessionType}
              </Badge>
            </div>
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <GlassCard variant="light" padding="sm" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <div className="text-center">
            <ProgressRing
              value={report.attendanceRate ?? 0}
              size={48}
              strokeWidth={4}
              color={getAttendanceColor(report.attendanceRate ?? 0)}
              showValue
              className="mx-auto mb-1"
            />
            <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.attendance')}</p>
          </div>
        </GlassCard>
        <GlassCard variant="light" padding="sm" className="border border-mtu-turquoise-200 dark:border-mtu-turquoise-500/20">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
            <div>
              <p className="text-lg font-bold text-mtu-turquoise-500 dark:text-mtu-turquoise-400">{report.attendedStudentsCount}</p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('attendance.present')}</p>
            </div>
          </div>
        </GlassCard>
        <GlassCard variant="light" padding="sm" className="border border-mtu-orange-200 dark:border-mtu-orange-500/20">
          <div className="flex items-center gap-2">
            <XCircle className="w-5 h-5 text-mtu-orange-500 dark:text-mtu-orange-400" />
            <div>
              <p className="text-lg font-bold text-mtu-orange-500 dark:text-mtu-orange-400">{report.absentStudentsCount}</p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('attendance.absent')}</p>
            </div>
          </div>
        </GlassCard>
        <GlassCard variant="light" padding="sm" className="border border-mtu-orange-200 dark:border-mtu-orange-500/20">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-mtu-orange-500 dark:text-mtu-orange-400" />
            <div>
              <p className="text-lg font-bold text-mtu-orange-500 dark:text-mtu-orange-400">{report.outOfClassStudentsCount}</p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('attendance.outsideClass')}</p>
            </div>
          </div>
        </GlassCard>
        <GlassCard variant="light" padding="sm" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
            <div>
              <p className="text-lg font-bold text-mtu-turquoise-500 dark:text-mtu-turquoise-400">{report.excusedStudentsCount}</p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('attendance.excused')}</p>
            </div>
          </div>
        </GlassCard>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mr-1">{t('report.filter', 'Filtre')}:</span>
        {(['all', 'excused', 'non-excused'] as ExcuseFilter[]).map(f => (
          <button
            key={f}
            type="button"
            onClick={() => setExcuseFilter(f)}
            className={[
              'px-2.5 py-1 rounded-lg text-xs font-medium transition-all duration-200',
              excuseFilter === f
                ? 'bg-mtu-turquoise-500 text-white shadow-sm'
                : 'bg-mtu-navy-100/40 dark:bg-white/5 text-mtu-gray-600 dark:text-mtu-gray-400 hover:bg-mtu-turquoise-100 dark:hover:bg-mtu-turquoise-500/10',
            ].join(' ')}
          >
            {f === 'all' ? t('report.all', 'Tümü')
             : f === 'excused' ? t('report.onlyExcused', 'Sadece Mazeretliler')
             : t('report.excludeExcused', 'Mazeretliler Hariç')}
          </button>
        ))}
      </div>

      <DataTable<SessionStudentAttendanceItem>
        data={filteredStudents}
        columns={columns}
        rowKey="studentId"
        sortable
        defaultSort={{ column: 'studentNumber', direction: 'asc' }}
        emptyTitle={t('admin.noStudentsFound')}
        emptyDescription={t('admin.noStudentsInSession')}
        variant="glass"
        maxHeight="350px"
        stickyHeader
      />

      <div className="flex justify-end gap-3 pt-2 border-t border-mtu-navy-100/50 dark:border-white/10">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleExportExcel}
        >
          {t('admin.downloadExcel')}
        </Button>
      </div>
    </div>
  ) : (
    <div className="text-center py-8 text-mtu-gray-500 dark:text-mtu-gray-400">
      Oturum verisi yüklenemedi.
    </div>
  );

  if (pageMode) {
    return <div className="space-y-4">{content}</div>;
  }

  return (
    <Modal isOpen onClose={onClose} title={modalTitle} size="6xl">
      {content}
    </Modal>
  );
}
