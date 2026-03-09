'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, MapPin, Clock, Download, CheckCircle, XCircle, FileText, AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { DataTable, type Column } from '@/components/organisms/DataTable';
import { reportsApi } from '@/services/api';
import { createStyledSheet } from '@/utils/excelExport';
import XLSX from 'xlsx-js-style';
import type { SessionStudentAttendance } from '@/types/report.types';
import { CHART_COLORS } from '../types';

interface SessionDetailModalProps {
  sessionId: number;
  onClose: () => void;
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

const getAttendanceColor = (rate: number) => {
  if (rate >= 80) return CHART_COLORS.success;
  if (rate >= 60) return CHART_COLORS.warning;
  return CHART_COLORS.danger;
};

const getStatusBadge = (student: SessionStudentAttendance) => {
  switch (student.attendanceStatus) {
    case 'Attended':
      if (student.isPresent && student.isValidLocation === false) {
        return <Badge variant="warning" size="sm">Sınıf Dışı</Badge>;
      }
      return <Badge variant="success" size="sm">Katıldı</Badge>;
    case 'Excused':
      return <Badge variant="default" size="sm">Mazeretli</Badge>;
    default:
      return <Badge variant="error" size="sm">Katılmadı</Badge>;
  }
};

export default function SessionDetailModal({
  sessionId,
  onClose,
}: SessionDetailModalProps) {
  const { data: report, isLoading } = useQuery({
    queryKey: ['teacher-session-details', sessionId],
    queryFn: () => reportsApi.getDetailedSessionReport(sessionId),
    staleTime: 60 * 1000,
  });

  // Derive excused count from studentsAttendance
  const excusedCount = useMemo(() => {
    if (!report?.studentsAttendance) return 0;
    return report.studentsAttendance.filter(s => s.attendanceStatus === 'Excused').length;
  }, [report?.studentsAttendance]);

  const columns: Column<SessionStudentAttendance>[] = [
    {
      id: 'studentNumber',
      header: 'Numara',
      accessor: 'studentNumber',
      sortable: true,
      width: '110px',
      cell: (_val, row) => (
        <span className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400 font-mono text-sm">{row.studentNumber}</span>
      ),
    },
    {
      id: 'studentName',
      header: 'Ad Soyad',
      accessor: 'studentName',
      sortable: true,
      cell: (_val, row) => (
        <div className="min-w-0">
          <span className="text-mtu-navy-900 dark:text-white text-sm">{row.studentName}</span>
          {row.isAtRiskInCourse && (
            <div className="flex items-center gap-1 mt-0.5">
              <AlertTriangle className="w-3 h-3 text-mtu-orange-500" />
              <span className="text-xs text-mtu-orange-500">{row.totalAbsencesInCourse} devamsızlık</span>
            </div>
          )}
        </div>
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
      id: 'checkinTime',
      header: 'Saat',
      accessor: 'checkinTime',
      sortable: true,
      width: '80px',
      align: 'center',
      cell: (_val, row) => {
        if (!row.checkinTime) return <span className="text-mtu-gray-500">-</span>;
        return (
          <span className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400 text-sm">
            {formatTime(row.checkinTime)}
          </span>
        );
      },
    },
    {
      id: 'location',
      header: 'Konum',
      accessor: 'isValidLocation',
      width: '80px',
      align: 'center',
      cell: (_val, row) => {
        if (!row.isPresent) return <span className="text-mtu-gray-500">-</span>;
        return row.isValidLocation ? (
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
      id: 'reason',
      header: 'Neden',
      accessor: 'notAttendedReason',
      width: '180px',
      cell: (_val, row) => {
        if (!row.notAttendedReason) return <span className="text-mtu-gray-400">-</span>;
        return (
          <span
            title={row.notAttendedReason}
            className="text-sm text-mtu-navy-700 dark:text-mtu-gray-300 line-clamp-2 leading-snug"
          >
            {row.notAttendedReason}
          </span>
        );
      },
    },
  ];

  const handleExportExcel = () => {
    if (!report?.studentsAttendance || report.studentsAttendance.length === 0) return;
    const statusMap: Record<string, string> = {
      Attended: 'Katıldı',
      NotAttended: 'Katılmadı',
      Excused: 'Mazeretli',
    };
    const headers = ['Öğrenci No', 'Ad Soyad', 'Durum', 'Saat', 'Konum Geçerli', 'Mesafe (m)', 'Devamsızlık Sayısı', 'Risk Durumu', 'Neden'];
    const data = report.studentsAttendance.map((s: any) => [
      s.studentNumber || '-',
      s.studentName || s.fullName || '-',
      statusMap[s.attendanceStatus] ?? s.attendanceStatus ?? '-',
      s.checkinTime ? formatTime(s.checkinTime) : '-',
      s.isPresent ? (s.isValidLocation ? 'Evet' : 'Hayır') : '-',
      s.distanceFromClassroom != null ? Math.round(s.distanceFromClassroom).toString() : '-',
      (s.totalAbsencesInCourse ?? 0).toString(),
      s.isAtRiskInCourse ? 'Riskli' : 'Normal',
      s.notAttendedReason ?? '-',
    ]);
    const wb = XLSX.utils.book_new();
    const ws = createStyledSheet({
      title: 'Yoklama Detayı',
      headers,
      data,
      percentCols: [],
    });
    // Öğrenci No sütununu text formatla (bilimsel gösterim önleme)
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
    for (let r = range.s.r + 1; r <= range.e.r; r++) {
      const cell = ws[XLSX.utils.encode_cell({r, c: 0})];
      if (cell) { cell.t = 's'; cell.z = '@'; }
    }
    XLSX.utils.book_append_sheet(wb, ws, 'Yoklama');
    XLSX.writeFile(wb, `Yoklama_Detay_${new Date().toISOString().split('T')[0]}.xlsx`);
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
                <FileText className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Ders</p>
                  <p className="text-sm text-mtu-navy-900 dark:text-white truncate">{report.courseName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0" />
                <div>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Saat</p>
                  <p className="text-sm text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                    {formatTime(report.startTime)} - {formatTime(report.endTime)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-mtu-gold-500 dark:text-mtu-gold-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Sınıf</p>
                  <p className="text-sm text-mtu-gold-600 dark:text-mtu-gold-400 truncate">{report.classroomName} - {report.buildingName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300 shrink-0" />
                <div>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Tip</p>
                  <Badge variant={report.sessionType === 'Theoretical' ? 'primary' : 'warning'} size="sm">
                    {report.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                  </Badge>
                </div>
              </div>
            </div>
          </GlassCard>

          {/* Attendance Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <GlassCard variant="light" padding="sm" className="border border-mtu-turquoise-200/40 dark:border-mtu-turquoise-500/20">
              <div className="text-center">
                <ProgressRing
                  value={report.attendanceRate ?? 0}
                  size={48}
                  strokeWidth={4}
                  color={getAttendanceColor(report.attendanceRate ?? 0)}
                  showValue
                  className="mx-auto mb-1"
                />
                <p className="text-xs font-medium text-mtu-gray-500 dark:text-mtu-gray-400">Katılım</p>
              </div>
            </GlassCard>
            <GlassCard variant="light" padding="sm" className="border border-mtu-turquoise-200/40 dark:border-mtu-turquoise-500/20">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-mtu-turquoise-100/60 dark:bg-mtu-turquoise-500/15">
                  <CheckCircle className="w-4.5 h-4.5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                </div>
                <div>
                  <p className="text-lg font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">{report.totalPresent}</p>
                  <p className="text-xs font-medium text-mtu-gray-500 dark:text-mtu-gray-400">Katıldı</p>
                </div>
              </div>
            </GlassCard>
            <GlassCard variant="light" padding="sm" className="border border-mtu-orange-200/40 dark:border-mtu-orange-500/20">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-mtu-orange-100/60 dark:bg-mtu-orange-500/15">
                  <XCircle className="w-4.5 h-4.5 text-mtu-orange-500 dark:text-mtu-orange-400" />
                </div>
                <div>
                  <p className="text-lg font-bold text-mtu-orange-600 dark:text-mtu-orange-400">{report.totalAbsent}</p>
                  <p className="text-xs font-medium text-mtu-gray-500 dark:text-mtu-gray-400">Katılmadı</p>
                </div>
              </div>
            </GlassCard>
            <GlassCard variant="light" padding="sm" className="border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-mtu-navy-100/60 dark:bg-mtu-navy-700/30">
                  <FileText className="w-4.5 h-4.5 text-mtu-navy-500 dark:text-mtu-navy-300" />
                </div>
                <div>
                  <p className="text-lg font-bold text-mtu-navy-600 dark:text-mtu-navy-300">{excusedCount}</p>
                  <p className="text-xs font-medium text-mtu-gray-500 dark:text-mtu-gray-400">Mazeretli</p>
                </div>
              </div>
            </GlassCard>
          </div>

          {/* Students Table */}
          <DataTable<SessionStudentAttendance>
            data={report.studentsAttendance || []}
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
