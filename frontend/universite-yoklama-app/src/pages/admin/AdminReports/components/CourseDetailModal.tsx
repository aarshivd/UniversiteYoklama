'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Users, TrendingUp, Clock, Download, Eye } from 'lucide-react';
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
import type { CourseSessionSummary } from '@/types/report.types';
import { CHART_COLORS } from '../types';

interface CourseDetailModalProps {
  courseId: number;
  courseName: string;
  courseCode: string;
  onClose: () => void;
  onSessionSelect: (sessionId: number) => void;
}

const getAttendanceColor = (rate: number) => {
  if (rate >= 80) return CHART_COLORS.success;
  if (rate >= 60) return CHART_COLORS.warning;
  return CHART_COLORS.danger;
};

export default function CourseDetailModal({
  courseId,
  courseName,
  courseCode,
  onClose,
  onSessionSelect,
}: CourseDetailModalProps) {
  const { data: sessions, isLoading } = useQuery({
    queryKey: ['admin-course-sessions', courseId],
    queryFn: () => reportsApi.getAdminCourseSessions(courseId),
    staleTime: 60 * 1000,
  });

  // Compute stats from sessions
  const stats = useMemo(() => {
    if (!sessions || sessions.length === 0) {
      return { totalSessions: 0, avgAttendance: 0, lowestAttendance: 0, totalStudents: 0 };
    }

    const completedSessions = sessions.filter(s => s.isCompleted);
    const rates = completedSessions.map(s =>
      s.enrolledStudentsCount > 0
        ? (s.attendedStudentsCount / s.enrolledStudentsCount) * 100
        : 0
    );
    const avg = rates.length > 0 ? rates.reduce((a, b) => a + b, 0) / rates.length : 0;
    const lowest = rates.length > 0 ? Math.min(...rates) : 0;
    const enrolled = sessions[0]?.enrolledStudentsCount ?? 0;

    return {
      totalSessions: sessions.length,
      avgAttendance: Math.round(avg * 10) / 10,
      lowestAttendance: Math.round(lowest * 10) / 10,
      totalStudents: enrolled,
    };
  }, [sessions]);

  const columns: Column<CourseSessionSummary>[] = [
    {
      id: 'sessionDate',
      header: 'Tarih',
      accessor: 'sessionDate',
      sortable: true,
      width: '110px',
      cell: (_val, row) => (
        <span className="text-mtu-navy-900 dark:text-white text-sm">
          {new Date(row.sessionDate).toLocaleDateString('tr-TR', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
    {
      id: 'time',
      header: 'Saat',
      accessor: 'startTime',
      width: '110px',
      cell: (_val, row) => (
        <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
          {row.startTime} - {row.endTime}
        </span>
      ),
    },
    {
      id: 'sessionType',
      header: 'Tip',
      accessor: 'sessionType',
      sortable: true,
      width: '90px',
      align: 'center',
      cell: (_val, row) => (
        <Badge variant={row.sessionType === 'Theoretical' ? 'info' : 'warning'} size="sm">
          {row.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
        </Badge>
      ),
    },
    {
      id: 'classroom',
      header: 'Sınıf',
      accessor: 'classroomName',
      width: '130px',
      cell: (_val, row) => (
        <div className="min-w-0">
          <p className="text-mtu-navy-900 dark:text-white text-sm truncate">{row.classroomName}</p>
          {row.buildingName && (
            <p className="text-xs text-mtu-gray-500 truncate">{row.buildingName}</p>
          )}
        </div>
      ),
    },
    {
      id: 'attendance',
      header: 'Katılım',
      accessor: 'attendedStudentsCount',
      sortable: true,
      width: '160px',
      align: 'center',
      cell: (_val, row) => {
        const rate = row.enrolledStudentsCount > 0
          ? (row.attendedStudentsCount / row.enrolledStudentsCount) * 100
          : 0;
        return (
          <div className="flex items-center justify-center gap-2">
            <ProgressRing
              value={rate}
              size={28}
              strokeWidth={3}
              color={getAttendanceColor(rate)}
              showValue={false}
            />
            <div className="text-sm">
              <span className="font-semibold" style={{ color: getAttendanceColor(rate) }}>
                %{rate.toFixed(0)}
              </span>
              <span className="text-mtu-gray-400 ml-1">
                ({row.attendedStudentsCount}/{row.enrolledStudentsCount})
              </span>
            </div>
          </div>
        );
      },
    },
    {
      id: 'status',
      header: 'Durum',
      accessor: 'isCompleted',
      width: '90px',
      align: 'center',
      cell: (_val, row) => (
        <Badge variant={row.isCompleted ? 'success' : 'warning'} size="sm">
          {row.isCompleted ? 'Tamamlandı' : 'Aktif'}
        </Badge>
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

  const handleExportExcel = () => {
    if (!sessions) return;
    const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
    const headers = ['#', 'Tarih', 'Saat', 'Tip', 'Sınıf', 'Bina', 'Katılan', 'Kayıtlı', 'Katılım (%)', 'Durum'];
    const data = sessions.map((s, i) => {
      const rate = s.enrolledStudentsCount > 0
        ? parseFloat(((s.attendedStudentsCount / s.enrolledStudentsCount) * 100).toFixed(1))
        : 0;
      return [
        i + 1,
        new Date(s.sessionDate).toLocaleDateString('tr-TR'),
        `${s.startTime}-${s.endTime}`,
        s.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama',
        s.classroomName,
        s.buildingName || '-',
        s.attendedStudentsCount,
        s.enrolledStudentsCount,
        rate,
        s.isCompleted ? 'Tamamlandı' : 'Aktif',
      ] as (string | number)[];
    });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, createStyledSheet({
      title: `${courseCode} — Oturum Detayları`,
      subtitle: courseName,
      headers,
      data,
      percentCols: [8],
      attendanceCol: 8,
    }), 'Oturumlar');
    XLSX.writeFile(wb, `${courseCode}_Oturumlar_${dateStr}.xlsx`);
  };

  return (
    <Modal isOpen onClose={onClose} title={`${courseCode} - ${courseName}`} size="6xl">
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <GlassCard variant="colored" padding="sm" className="border-mtu-turquoise-500/20">
              <div className="flex items-center gap-2 mb-1">
                <Calendar className="w-4 h-4 text-mtu-turquoise-400" />
                <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Toplam Oturum</span>
              </div>
              <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{stats.totalSessions}</p>
            </GlassCard>
            <GlassCard variant="colored" padding="sm" className="border-mtu-turquoise-500/20">
              <div className="flex items-center gap-2 mb-1">
                <Users className="w-4 h-4 text-mtu-turquoise-400" />
                <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Kayıtlı Öğrenci</span>
              </div>
              <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{stats.totalStudents}</p>
            </GlassCard>
            <GlassCard variant="colored" padding="sm" className="border-mtu-turquoise-300 dark:border-mtu-turquoise-500/20">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Ort. Katılım</span>
              </div>
              <p className="text-xl font-bold" style={{ color: getAttendanceColor(stats.avgAttendance) }}>
                %{stats.avgAttendance}
              </p>
            </GlassCard>
            <GlassCard variant="colored" padding="sm" className="border-mtu-orange-300 dark:border-mtu-orange-500/20">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-mtu-orange-500 dark:text-mtu-orange-400" />
                <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">En Düşük</span>
              </div>
              <p className="text-xl font-bold" style={{ color: getAttendanceColor(stats.lowestAttendance) }}>
                %{stats.lowestAttendance}
              </p>
            </GlassCard>
          </div>

          {/* Sessions Table */}
          <DataTable<CourseSessionSummary>
            data={sessions || []}
            columns={columns}
            rowKey="sessionId"
            sortable
            defaultSort={{ column: 'sessionDate', direction: 'desc' }}
            onRowClick={(row) => onSessionSelect(row.sessionId)}
            emptyTitle="Oturum bulunamadı"
            emptyDescription="Bu ders için henüz yoklama oturumu oluşturulmamış."
            variant="glass"
            maxHeight="400px"
            stickyHeader
            rowClassName="cursor-pointer hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/5 transition-all duration-300"
          />

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2 border-t border-mtu-navy-100/50 dark:border-white/10">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportExcel}
              disabled={!sessions?.length}
            >
              <Download className="w-4 h-4 mr-2" />
              Excel İndir
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
