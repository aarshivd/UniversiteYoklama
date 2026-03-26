'use client';


import { useMemo } from 'react';
import { GraduationCap, Eye } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { DataTable, type Column } from '@/components/organisms/DataTable';
import type { ExamAttendanceReport } from '@/types/report.types';

export interface ExamCourseSummary {
  courseCode: string;
  courseName: string;
  courseId: number;
  midterm?: { rate: number; isFinalized: boolean };
  final?: { rate: number; isFinalized: boolean };
  makeup?: { rate: number; isFinalized: boolean };
  totalExams: number;
  avgRate: number;
  exams: ExamAttendanceReport[];
}

interface ExamCourseAttendanceTableProps {
  exams: ExamAttendanceReport[];
  isLoading: boolean;
  onCourseSelect: (courseCode: string, courseName: string, exams: ExamAttendanceReport[]) => void;
}

const getAttendanceColor = (rate: number) => {
  
  if (rate >= 80) return '#10b981';
  if (rate >= 60) return '#f59e0b';
  return '#ef4444';
};

export default function ExamCourseAttendanceTable({ exams, isLoading, onCourseSelect }: ExamCourseAttendanceTableProps) {
  const courseSummaries = useMemo<ExamCourseSummary[]>(() => {
  
    const grouped = new Map<string, ExamAttendanceReport[]>();

    exams.forEach((exam) => {
  
      const key = exam.courseCode;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(exam);
    });

    return Array.from(grouped.entries()).map(([courseCode, courseExams]) => {
  
      const first = courseExams[0]!;
      const midtermExam = courseExams.find((e) => e.examType === 'Midterm');
      const finalExam = courseExams.find((e) => e.examType === 'Final');
      const makeupExam = courseExams.find((e) => e.examType === 'Makeup');

      const finalizedExams = courseExams.filter((e) => e.isFinalized);
      const rates = finalizedExams.map((e) => e.attendanceRate);
      const avgRate = rates.length > 0 ? Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 10) / 10 : 0;

      return {
        courseCode,
        courseName: first.courseName,
        courseId: first.courseId,
        midterm: midtermExam ? { rate: midtermExam.attendanceRate, isFinalized: midtermExam.isFinalized } : undefined,
        final: finalExam ? { rate: finalExam.attendanceRate, isFinalized: finalExam.isFinalized } : undefined,
        makeup: makeupExam ? { rate: makeupExam.attendanceRate, isFinalized: makeupExam.isFinalized } : undefined,
        totalExams: courseExams.length,
        avgRate,
        exams: courseExams,
      };
    }).sort((a, b) => a.courseCode.localeCompare(b.courseCode));
  }, [exams]);

  const renderExamTypeCell = (examInfo?: { rate: number; isFinalized: boolean }) => {
  
    if (!examInfo) {
      return <span className="text-mtu-gray-300 dark:text-mtu-gray-600 text-sm">—</span>;
    }
    if (!examInfo.isFinalized) {
      return <Badge variant="default" size="sm">Bekliyor</Badge>;
    }
    return (
      <div className="flex items-center justify-center gap-1.5">
        <ProgressRing
          value={examInfo.rate}
          size={26}
          strokeWidth={3}
          color={getAttendanceColor(examInfo.rate)}
          showValue={false}
        />
        <span className="text-sm font-semibold tabular-nums" style={{ color: getAttendanceColor(examInfo.rate) }}>
          %{examInfo.rate.toFixed(0)}
        </span>
      </div>
    );
  };

  const columns: Column<ExamCourseSummary>[] = [
    {
      id: 'course',
      header: 'Ders',
      accessor: 'courseCode',
      sortable: true,
      cell: (_val, row) => (
        <div className="py-1">
          <span className="text-mtu-turquoise-500 dark:text-mtu-turquoise-400 font-mono text-xs font-semibold">
            {row.courseCode}
          </span>
          <p className="text-mtu-navy-900 dark:text-white font-medium text-sm truncate mt-0.5">
            {row.courseName}
          </p>
        </div>
      ),
    },
    {
      id: 'midterm',
      header: 'Vize',
      accessor: () => null,
      width: '100px',
      align: 'center',
      cell: (_val, row) => renderExamTypeCell(row.midterm),
    },
    {
      id: 'final',
      header: 'Final',
      accessor: () => null,
      width: '100px',
      align: 'center',
      cell: (_val, row) => renderExamTypeCell(row.final),
    },
    {
      id: 'makeup',
      header: 'Bütünleme',
      accessor: () => null,
      width: '100px',
      align: 'center',
      cell: (_val, row) => renderExamTypeCell(row.makeup),
    },
    {
      id: 'avgRate',
      header: 'Ort. Katılım',
      accessor: 'avgRate',
      sortable: true,
      width: '120px',
      align: 'center',
      cell: (_val, row) => (
        <div className="flex items-center justify-center gap-2">
          <ProgressRing
            value={row.avgRate}
            size={30}
            strokeWidth={3}
            color={getAttendanceColor(row.avgRate)}
            showValue={false}
          />
          <span className="text-sm font-bold tabular-nums" style={{ color: getAttendanceColor(row.avgRate) }}>
            %{row.avgRate.toFixed(0)}
          </span>
        </div>
      ),
    },
    {
      id: 'totalExams',
      header: 'Sınav',
      accessor: 'totalExams',
      width: '80px',
      align: 'center',
      cell: (_val, row) => (
        <Badge variant="error" size="sm">{row.totalExams}</Badge>
      ),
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
    <GlassCard variant="strong" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-mtu-navy-100/50 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-linear-to-br from-red-100 to-red-50 dark:from-red-500/20 dark:to-red-400/10 border border-red-200/50 dark:border-red-500/20 shadow-sm">
            <GraduationCap className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Sınav Yoklama Yönetimi</h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              {courseSummaries.length} ders — satıra tıklayarak sınav yoklamalarını yönetin
            </p>
          </div>
        </div>
      </div>

      <DataTable<ExamCourseSummary>
        data={courseSummaries}
        columns={columns}
        rowKey="courseCode"
        sortable
        defaultSort={{ column: 'courseCode', direction: 'asc' }}
        onRowClick={(row) => onCourseSelect(row.courseCode, row.courseName, row.exams)}
        isLoading={isLoading}
        emptyTitle="Sınav bulunamadı"
        emptyDescription="Bu dönem için sınav yoklama kaydı bulunmamaktadır."
        variant="glass"
        rowClassName="cursor-pointer hover:bg-red-50/40 dark:hover:bg-red-500/5 transition-all duration-300 border-l-2 border-l-transparent hover:border-l-red-400/50"
      />
    </GlassCard>
  );
}
