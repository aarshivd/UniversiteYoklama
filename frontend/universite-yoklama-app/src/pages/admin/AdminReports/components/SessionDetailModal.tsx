'use client';

import { useQuery } from '@tanstack/react-query';
import { Calendar, MapPin, Clock, Download, CheckCircle, XCircle, AlertCircle, FileText } from 'lucide-react';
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

interface SessionDetailModalProps {
  sessionId: number;
  onClose: () => void;
}

const getAttendanceColor = (rate: number) => {
  if (rate >= 80) return CHART_COLORS.success;
  if (rate >= 60) return CHART_COLORS.warning;
  return CHART_COLORS.danger;
};

const getStatusBadge = (student: SessionStudentAttendanceItem) => {
  if (student.isPresent && student.isLocationValid) {
    return <Badge variant="success" size="sm">Katıldı</Badge>;
  }
  if (student.isPresent && !student.isLocationValid) {
    return <Badge variant="warning" size="sm">Sınıf Dışı</Badge>;
  }
  if (student.isExcused) {
    return <Badge variant="default" size="sm">Mazeretli</Badge>;
  }
  return <Badge variant="error" size="sm">Katılmadı</Badge>;
};

export default function SessionDetailModal({
  sessionId,
  onClose,
}: SessionDetailModalProps) {
  const { data: report, isLoading } = useQuery({
    queryKey: ['admin-session-details', sessionId],
    queryFn: () => reportsApi.getAdminSessionAttendanceDetails(sessionId),
    staleTime: 60 * 1000,
  });

  const columns: Column<SessionStudentAttendanceItem>[] = [
    {
      id: 'studentNumber',
      header: 'Numara',
      accessor: 'studentNumber',
      sortable: true,
      width: '110px',
      cell: (_val, row) => (
        <span className="text-mtu-turquoise-400 font-mono text-sm">{row.studentNumber}</span>
      ),
    },
    {
      id: 'studentName',
      header: 'Ad Soyad',
      accessor: 'studentName',
      sortable: true,
      cell: (_val, row) => (
        <span className="text-mtu-navy-900 dark:text-white text-sm">{row.studentName}</span>
      ),
    },
    {
      id: 'status',
      header: 'Durum',
      accessor: 'attendanceStatus',
      sortable: true,
      width: '110px',
      align: 'center',
      cell: (_val, row) => getStatusBadge(row),
    },
    {
      id: 'attendanceTime',
      header: 'Saat',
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
      header: 'Konum',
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
      header: 'Mesafe',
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
      header: 'Mazeret',
      accessor: 'isExcused',
      width: '80px',
      align: 'center',
      cell: (_val, row) => {
        if (!row.isExcused) return <span className="text-mtu-gray-500">-</span>;
        return (
          <Badge variant="default" size="sm" title={row.excuseReason ?? ''}>
            {row.excuseStatus === 'Approved' ? 'Onaylı' : 'Bekliyor'}
          </Badge>
        );
      },
    },
  ];

  const handleExportExcel = () => {
    if (!report) return;
    const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
    const sessionDateStr = new Date(report.sessionDate).toLocaleDateString('tr-TR').replace(/\./g, '-');
    const headers = ['#', 'Öğrenci No', 'Ad Soyad', 'Durum', 'Katılım Saati', 'Konum', 'Mesafe (m)', 'Mazeretli', 'Mazeret Nedeni'];
    const data = report.studentAttendances.map((s, i) => [
      i + 1,
      s.studentNumber,
      s.studentName,
      s.isPresent && s.isLocationValid ? 'Katıldı' :
        s.isPresent && !s.isLocationValid ? 'Sınıf Dışı' :
        s.isExcused ? 'Mazeretli' : 'Katılmadı',
      s.attendanceTime
        ? new Date(s.attendanceTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
        : '-',
      s.isPresent ? (s.isLocationValid ? 'Geçerli' : 'Geçersiz') : '-',
      s.distanceFromClassroom != null ? Math.round(s.distanceFromClassroom) : '-',
      s.isExcused ? 'Evet' : 'Hayır',
      s.excuseReason ?? '-',
    ] as (string | number)[]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, createStyledSheet({
      title: `${report.courseCode} — Oturum Yoklama Detayı`,
      subtitle: `${new Date(report.sessionDate).toLocaleDateString('tr-TR')} | ${report.startTime}-${report.endTime}`,
      headers,
      data,
      percentCols: [],
    }), 'Öğrenciler');
    XLSX.writeFile(wb, `Oturum_${report.courseCode}_${sessionDateStr}_${dateStr}.xlsx`);
  };

  const sessionDate = report ? new Date(report.sessionDate).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }) : '';

  const modalTitle = report
    ? `${report.courseCode} - ${sessionDate}`
    : 'Oturum Detayı';

  return (
    <Modal isOpen onClose={onClose} title={modalTitle} size="6xl">
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : report ? (
        <div className="space-y-4">
          {/* Session Info */}
          <GlassCard variant="light" padding="sm" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-mtu-turquoise-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Ders</p>
                  <p className="text-sm text-mtu-navy-900 dark:text-white truncate">{report.courseName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-mtu-turquoise-400 shrink-0" />
                <div>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Saat</p>
                  <p className="text-sm text-mtu-navy-900 dark:text-white">{report.startTime} - {report.endTime}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-mtu-turquoise-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Sınıf</p>
                  <p className="text-sm text-mtu-navy-900 dark:text-white truncate">{report.classroomName} - {report.buildingName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-mtu-turquoise-400 shrink-0" />
                <div>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Tip</p>
                  <Badge variant={report.sessionType === 'Theoretical' ? 'info' : 'warning'} size="sm">
                    {report.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                  </Badge>
                </div>
              </div>
            </div>
          </GlassCard>

          {/* Attendance Stats */}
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
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Katılım</p>
              </div>
            </GlassCard>
            <GlassCard variant="light" padding="sm" className="border border-mtu-turquoise-200 dark:border-mtu-turquoise-500/20">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                <div>
                  <p className="text-lg font-bold text-mtu-turquoise-500 dark:text-mtu-turquoise-400">{report.attendedStudentsCount}</p>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Katıldı</p>
                </div>
              </div>
            </GlassCard>
            <GlassCard variant="light" padding="sm" className="border border-mtu-orange-200 dark:border-mtu-orange-500/20">
              <div className="flex items-center gap-2">
                <XCircle className="w-5 h-5 text-mtu-orange-500 dark:text-mtu-orange-400" />
                <div>
                  <p className="text-lg font-bold text-mtu-orange-500 dark:text-mtu-orange-400">{report.absentStudentsCount}</p>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Katılmadı</p>
                </div>
              </div>
            </GlassCard>
            <GlassCard variant="light" padding="sm" className="border border-mtu-orange-200 dark:border-mtu-orange-500/20">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-mtu-orange-500 dark:text-mtu-orange-400" />
                <div>
                  <p className="text-lg font-bold text-mtu-orange-500 dark:text-mtu-orange-400">{report.outOfClassStudentsCount}</p>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Sınıf Dışı</p>
                </div>
              </div>
            </GlassCard>
            <GlassCard variant="light" padding="sm" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                <div>
                  <p className="text-lg font-bold text-mtu-turquoise-500 dark:text-mtu-turquoise-400">{report.excusedStudentsCount}</p>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Mazeretli</p>
                </div>
              </div>
            </GlassCard>
          </div>

          {/* Students Table */}
          <DataTable<SessionStudentAttendanceItem>
            data={report.studentAttendances || []}
            columns={columns}
            rowKey="studentId"
            sortable
            defaultSort={{ column: 'studentNumber', direction: 'asc' }}
            emptyTitle="Öğrenci bulunamadı"
            emptyDescription="Bu oturumda kayıtlı öğrenci bilgisi yok."
            variant="glass"
            maxHeight="350px"
            stickyHeader
          />

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2 border-t border-mtu-navy-100/50 dark:border-white/10">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportExcel}
            >
              <Download className="w-4 h-4 mr-2" />
              Excel İndir
            </Button>
          </div>
        </div>
      ) : (
        <div className="text-center py-8 text-mtu-gray-500 dark:text-mtu-gray-400">
          Oturum verisi yüklenemedi.
        </div>
      )}
    </Modal>
  );
}
