'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Users, TrendingUp, AlertTriangle, Eye } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { DataTable, type Column } from '@/components/organisms/DataTable';
import { reportsApi } from '@/services/api';
import type { CourseSessionSummary } from '@/types/report.types';
import { getAttendanceColor, getCourseTypeConfig } from '../types';

interface SessionListModalProps {
  courseId: number;
  courseName: string;
  courseCode: string;
  onClose: () => void;
  onSessionSelect: (sessionId: number) => void;
}

export default function SessionListModal({
  courseId,
  courseName,
  courseCode,
  onClose,
  onSessionSelect,
}: SessionListModalProps) {
  const { t } = useTranslation();
  const { data: sessions, isLoading } = useQuery({
    queryKey: ['admin-course-sessions', courseId],
    queryFn: () => reportsApi.getAdminCourseSessions(courseId),
    staleTime: 60 * 1000,
  });

  // Filter out exam sessions — exams have their own section
  const regularSessions = useMemo(
    () => sessions?.filter(s => !s.examSessionId) ?? [],
    [sessions],
  );

  const stats = useMemo(() => {
  
    if (regularSessions.length === 0) {
      return { totalSessions: 0, avgAttendance: 0, lowestAttendance: 0, totalStudents: 0 };
    }

    const completedSessions = regularSessions.filter(s => s.isCompleted);
    const rates = completedSessions.map(s =>
      s.enrolledStudentsCount > 0
        ? (s.attendedStudentsCount / s.enrolledStudentsCount) * 100
        : 0
    );
    const avg = rates.length > 0 ? rates.reduce((a, b) => a + b, 0) / rates.length : 0;
    const lowest = rates.length > 0 ? Math.min(...rates) : 0;
    const enrolled = regularSessions[0]?.enrolledStudentsCount ?? 0;

    return {
      totalSessions: regularSessions.length,
      avgAttendance: Math.round(avg * 10) / 10,
      lowestAttendance: Math.round(lowest * 10) / 10,
      totalStudents: enrolled,
    };
  }, [regularSessions]);

  const columns: Column<CourseSessionSummary>[] = [
    {
      id: 'sessionDate',
      header: 'Tarih',
      accessor: 'sessionDate',
      sortable: true,
      width: '110px',
      cell: (_val, row) => (
        <span className="text-mtu-navy-900 dark:text-white text-sm font-medium">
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
      width: '100px',
      align: 'center',
      cell: (_val, row) => {
  
        const config = getCourseTypeConfig(row.sessionType);
        return (
          <Badge variant={config.badgeVariant} size="sm">
            {config.label}
          </Badge>
        );
      },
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
  
        if (!row.isCompleted) {
          return <Badge variant="warning" size="sm">Devam Ediyor</Badge>;
        }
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
    <Modal isOpen onClose={onClose} title={`${courseCode} — ${courseName}`} size="full">
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {/* Toplam Oturum — navy */}
            <GlassCard variant="colored" padding="sm" className="border-mtu-navy-200 dark:border-mtu-navy-600">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-mtu-navy-100/60 dark:bg-mtu-navy-500/20">
                  <Calendar className="w-4 h-4 text-mtu-navy-600 dark:text-mtu-navy-300" />
                </div>
                <div>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('common.totalSessions')}</p>
                  <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{stats.totalSessions}</p>
                </div>
              </div>
            </GlassCard>

            {/* Kayıtlı Öğrenci — turquoise */}
            <GlassCard variant="colored" padding="sm" className="border-mtu-turquoise-200 dark:border-mtu-turquoise-500/20">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-mtu-turquoise-100/60 dark:bg-mtu-turquoise-500/15">
                  <Users className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                </div>
                <div>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Kayıtlı Öğrenci</p>
                  <p className="text-xl font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">{stats.totalStudents}</p>
                </div>
              </div>
            </GlassCard>

            {/* Ort. Katılım — dynamic color */}
            <GlassCard variant="colored" padding="sm" style={{ borderColor: `${getAttendanceColor(stats.avgAttendance)}30` }}>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg" style={{ backgroundColor: `${getAttendanceColor(stats.avgAttendance)}15` }}>
                  <TrendingUp className="w-4 h-4" style={{ color: getAttendanceColor(stats.avgAttendance) }} />
                </div>
                <div>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Ort. Katılım</p>
                  <p className="text-xl font-bold" style={{ color: getAttendanceColor(stats.avgAttendance) }}>
                    %{stats.avgAttendance}
                  </p>
                </div>
              </div>
            </GlassCard>

            {/* En Düşük — orange */}
            <GlassCard variant="colored" padding="sm" className="border-mtu-orange-200 dark:border-mtu-orange-500/20">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-mtu-orange-100/60 dark:bg-mtu-orange-500/15">
                  <AlertTriangle className="w-4 h-4 text-mtu-orange-600 dark:text-mtu-orange-400" />
                </div>
                <div>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">En Düşük</p>
                  <p className="text-xl font-bold" style={{ color: getAttendanceColor(stats.lowestAttendance) }}>
                    %{stats.lowestAttendance}
                  </p>
                </div>
              </div>
            </GlassCard>
          </div>

          {/* Sessions Table */}
          <DataTable<CourseSessionSummary>
            data={regularSessions}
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
            rowClassName={(row) => {
  
              const rate = row.enrolledStudentsCount > 0
                ? (row.attendedStudentsCount / row.enrolledStudentsCount) * 100
                : 0;
              const borderColor = rate >= 80
                ? 'border-l-emerald-400/60'
                : rate >= 60
                  ? 'border-l-amber-400/60'
                  : 'border-l-red-400/60';
              return `cursor-pointer hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/5 transition-all duration-300 border-l-3 ${borderColor}`;
            }}
          />
        </div>
      )}
    </Modal>
  );
}
