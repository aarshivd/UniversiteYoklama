'use client';


import { useMemo } from 'react';
import { Calendar, Users, TrendingUp, Eye } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { DataTable, type Column } from '@/components/organisms/DataTable';
import type { ExamAttendanceReport } from '@/types/report.types';
import { getAttendanceColor } from '@/utils/chartHelpers';

interface ExamCourseDetailModalProps {
  courseCode: string;
  courseName: string;
  exams: ExamAttendanceReport[];
  onClose: () => void;
  onExamSelect: (exam: ExamAttendanceReport) => void;
}

const EXAM_TYPE_ORDER: Record<string, number> = { Midterm: 0, Final: 1, Makeup: 2 };

export default function ExamCourseDetailModal({
  courseCode,
  courseName: _courseName,
  exams,
  onClose,
  onExamSelect,
}: ExamCourseDetailModalProps) {
  const { t } = useTranslation();
  const sortedExams = useMemo(
    () => [...exams].sort((a, b) => (EXAM_TYPE_ORDER[a.examType] ?? 9) - (EXAM_TYPE_ORDER[b.examType] ?? 9)),
    [exams],
  );

  const stats = useMemo(() => {
  
    const finalizedExams = exams.filter((e) => e.isFinalized);
    const rates = finalizedExams.map((e) => e.attendanceRate);
    const avg = rates.length > 0 ? Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 10) / 10 : 0;
    const enrolled = exams[0]?.enrolledCount ?? 0;
    return { totalExams: exams.length, avgAttendance: avg, enrolledStudents: enrolled };
  }, [exams]);

  const columns: Column<ExamAttendanceReport>[] = [
    {
      id: 'examType',
      header: t('admin.examTypeLabel'),
      accessor: 'examTypeName',
      width: '130px',
      cell: (_val, row) => (
        <Badge variant="error" size="sm">
          {t('excuse.examType', { type: row.examTypeName })}
        </Badge>
      ),
    },
    {
      id: 'examDate',
      header: t('common.date'),
      accessor: 'examDate',
      width: '110px',
      cell: (_val, row) => (
        <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">{row.examDate}</span>
      ),
    },
    {
      id: 'timeRange',
      header: t('common.time'),
      accessor: 'timeRange',
      width: '120px',
      cell: (_val, row) => (
        <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">{row.timeRange}</span>
      ),
    },
    {
      id: 'classroomName',
      header: t('admin.classroom'),
      accessor: 'classroomName',
      width: '120px',
      cell: (_val, row) => (
        <span className="text-mtu-navy-900 dark:text-white text-sm truncate">{row.classroomName}</span>
      ),
    },
    {
      id: 'teacherName',
      header: t('admin.teacher'),
      accessor: 'teacherName',
      width: '140px',
      cell: (_val, row) => (
        <span className="text-mtu-navy-900 dark:text-white text-sm truncate">{row.teacherName || '—'}</span>
      ),
    },
    {
      id: 'attendance',
      header: t('admin.attendance'),
      accessor: 'attendanceRate',
      width: '160px',
      align: 'center',
      cell: (_val, row) => {
  
        if (!row.isFinalized) {
          return <Badge variant="default" size="sm">{t('excuse.pendingShort')}</Badge>;
        }
        const rate = row.attendanceRate ?? 0;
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
              <span className="font-semibold tabular-nums" style={{ color: getAttendanceColor(rate) }}>
                %{rate.toFixed(0)}
              </span>
              <span className="text-mtu-gray-400 ml-1 text-xs">
                ({row.attendedCount}/{row.enrolledCount})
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
      width: '44px',
      align: 'center',
      cell: () => (
        <div className="p-1 rounded-md hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
          <Eye className="w-4 h-4 text-red-500 dark:text-red-400" />
        </div>
      ),
    },
  ];

  return (
    <Modal isOpen onClose={onClose} title={`${courseCode} — ${t('admin.examAttendance')}`} size="5xl">
      <div className="space-y-4">
        {}
        <div className="grid grid-cols-3 gap-3">
          <GlassCard variant="colored" padding="sm" className="border-red-300/30 dark:border-red-500/20">
            <div className="flex items-center gap-2 mb-1">
              <Calendar className="w-4 h-4 text-red-500 dark:text-red-400" />
              <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.totalExams')}</span>
            </div>
            <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{stats.totalExams}</p>
          </GlassCard>
          <GlassCard variant="colored" padding="sm" className="border-mtu-turquoise-300 dark:border-mtu-turquoise-500/20">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.avgAttendance')}</span>
            </div>
            <p className="text-xl font-bold" style={{ color: getAttendanceColor(stats.avgAttendance) }}>
              %{stats.avgAttendance}
            </p>
          </GlassCard>
          <GlassCard variant="colored" padding="sm" className="border-mtu-navy-200/30 dark:border-white/10">
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-mtu-turquoise-400" />
              <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.enrolledStudents')}</span>
            </div>
            <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{stats.enrolledStudents}</p>
          </GlassCard>
        </div>

        {}
        <DataTable<ExamAttendanceReport>
          data={sortedExams}
          columns={columns}
          rowKey="examSessionId"
          onRowClick={(row) => onExamSelect(row)}
          emptyTitle={t('admin.noExamFound')}
          emptyDescription={t('admin.noExamForCourse')}
          variant="glass"
          rowClassName="cursor-pointer hover:bg-red-50/40 dark:hover:bg-red-500/5 transition-all duration-300 border-l-2 border-l-transparent hover:border-l-red-400/50"
        />
      </div>
    </Modal>
  );
}

