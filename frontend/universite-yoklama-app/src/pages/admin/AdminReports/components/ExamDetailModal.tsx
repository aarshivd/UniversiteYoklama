'use client';


import { Clock, CheckCircle, XCircle, AlertCircle, FileText } from 'lucide-react';
import * as XLSX from 'xlsx-js-style';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { DataTable, type Column } from '@/components/organisms/DataTable';
import { createStyledSheet } from '@/utils/excelExport';
import type { ExamAttendanceReport, ExamStudentAttendance } from '@/types/report.types';
import { CHART_COLORS } from '../types';

interface ExamDetailModalProps {
  exam: ExamAttendanceReport;
  onClose: () => void;
}

const getAttendanceColor = (rate: number) => {
  
  if (rate >= 80) return CHART_COLORS.success;
  if (rate >= 60) return CHART_COLORS.warning;
  return CHART_COLORS.danger;
};

const getStatusBadge = (student: ExamStudentAttendance) => {
  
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

const getStatusText = (s: ExamStudentAttendance): string => {
  
  if (s.isPresent && s.isLocationValid) return 'Katıldı';
  if (s.isPresent && !s.isLocationValid) return 'Sınıf Dışı';
  if (s.isExcused) return 'Mazeretli';
  return 'Katılmadı';
};

export default function ExamDetailModal({ exam, onClose }: ExamDetailModalProps) {
  const absentCount = exam.enrolledCount - exam.attendedCount;
  const isFinalized = exam.isFinalized;

  const columns: Column<ExamStudentAttendance & { _index: number }>[] = [
    {
      id: 'index',
      header: '#',
      accessor: '_index',
      width: '50px',
      align: 'center',
      cell: (_val, row) => (
        <span className="text-mtu-gray-400 text-sm tabular-nums">{row._index}</span>
      ),
    },
    {
      id: 'studentNumber',
      header: 'Numara',
      accessor: 'studentNumber',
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
        <span className="text-mtu-navy-900 dark:text-white text-sm font-medium">{row.studentName}</span>
      ),
    },
    {
      id: 'status',
      header: 'Durum',
      accessor: 'isPresent',
      width: '110px',
      align: 'center',
      cell: (_val, row) => {
  
        if (!isFinalized) return <span className="text-mtu-gray-400">—</span>;
        return getStatusBadge(row);
      },
    },
    {
      id: 'attendanceTime',
      header: 'Saat',
      accessor: 'attendanceTime',
      sortable: true,
      width: '80px',
      align: 'center',
      cell: (_val, row) => {
  
        if (!isFinalized || !row.attendanceTime) return <span className="text-mtu-gray-500">-</span>;
        return (
          <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
            {row.attendanceTime.slice(0, 5)}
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
  
        if (!isFinalized || !row.isPresent) return <span className="text-mtu-gray-500">-</span>;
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
  
        if (!isFinalized || row.distanceFromClassroom == null || !row.isPresent) {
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
  
        if (!isFinalized || !row.isExcused) return <span className="text-mtu-gray-500">-</span>;
        return (
          <span title={row.excuseReason ?? ''}>
            <Badge variant="default" size="sm">
              {row.excuseStatus === 'Approved' ? 'Onaylı' : 'Bekliyor'}
            </Badge>
          </span>
        );
      },
    },
  ];

  const tableData = exam.students.map((s, i) => ({ ...s, _index: i + 1 }));

  const handleExportExcel = () => {
  
    const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
    const headers = ['#', 'Öğrenci No', 'Ad Soyad', 'Durum', 'Yoklama Saati', 'Konum', 'Mesafe (m)', 'Mazeretli', 'Mazeret Nedeni'];
    const data = exam.students.map((s, i) => [
      i + 1,
      s.studentNumber,
      s.studentName,
      isFinalized ? getStatusText(s) : '—',
      isFinalized && s.attendanceTime ? s.attendanceTime.slice(0, 5) : '-',
      isFinalized && s.isPresent ? (s.isLocationValid ? 'Geçerli' : 'Geçersiz') : '-',
      isFinalized && s.distanceFromClassroom != null ? Math.round(s.distanceFromClassroom) : '-',
      isFinalized ? (s.isExcused ? 'Evet' : 'Hayır') : '-',
      isFinalized ? (s.excuseReason ?? '-') : '-',
    ] as (string | number)[]);

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, createStyledSheet({
      title: `${exam.courseCode} — ${exam.examTypeName} Sınavı`,
      subtitle: `${exam.courseName} | ${exam.examDate} ${exam.timeRange} | ${exam.classroomName}`,
      headers,
      data,
    }), 'Öğrenci Listesi');

    XLSX.writeFile(wb, `${exam.courseCode}_${exam.examTypeName}_${exam.examDate}_${dateStr}.xlsx`);
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`${exam.courseCode} — ${exam.examTypeName} Sınavı`}
      size="6xl"
    >
      <div className="space-y-4">
        {/* Exam info */}
        <div className="flex flex-wrap gap-2 text-sm text-mtu-gray-600 dark:text-mtu-gray-300">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {exam.examDate} · {exam.timeRange}
          </span>
          <span>·</span>
          <span>{exam.classroomName}</span>
          {exam.teacherName && <><span>·</span><span>{exam.teacherName}</span></>}
          {!isFinalized && (
            <Badge variant="warning" size="sm" className="ml-2">Henüz Sonuçlandırılmamış</Badge>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <GlassCard variant="light" padding="sm" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
            <div className="text-center">
              <ProgressRing
                value={isFinalized ? exam.attendanceRate : 0}
                size={48}
                strokeWidth={4}
                color={isFinalized ? getAttendanceColor(exam.attendanceRate) : '#9ca3af'}
                showValue={isFinalized}
                className="mx-auto mb-1"
              />
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Katılım</p>
            </div>
          </GlassCard>
          <GlassCard variant="light" padding="sm" className="border border-emerald-200 dark:border-emerald-500/20">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
              <div>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {isFinalized ? exam.attendedCount : '—'}
                </p>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Katıldı</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard variant="light" padding="sm" className="border border-red-200 dark:border-red-500/20">
            <div className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-500 dark:text-red-400" />
              <div>
                <p className="text-lg font-bold text-red-600 dark:text-red-400">
                  {isFinalized ? absentCount : '—'}
                </p>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Katılmadı</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard variant="light" padding="sm" className="border border-mtu-orange-200 dark:border-mtu-orange-500/20">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-mtu-orange-500 dark:text-mtu-orange-400" />
              <div>
                <p className="text-lg font-bold text-mtu-orange-500 dark:text-mtu-orange-400">
                  {isFinalized ? (exam.outOfClassCount ?? 0) : '—'}
                </p>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Sınıf Dışı</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard variant="light" padding="sm" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              <div>
                <p className="text-lg font-bold text-mtu-turquoise-500 dark:text-mtu-turquoise-400">
                  {isFinalized ? (exam.excusedCount ?? 0) : '—'}
                </p>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Mazeretli</p>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Student Table */}
        <DataTable<ExamStudentAttendance & { _index: number }>
          data={tableData}
          columns={columns}
          rowKey="studentNumber"
          sortable
          defaultSort={{ column: 'studentName', direction: 'asc' }}
          emptyTitle="Öğrenci bulunamadı"
          emptyDescription="Bu sınav için kayıtlı öğrenci bulunmamaktadır."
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
            disabled={!exam.students.length}
          >
            Excel İndir
          </Button>
        </div>
      </div>
    </Modal>
  );
}
