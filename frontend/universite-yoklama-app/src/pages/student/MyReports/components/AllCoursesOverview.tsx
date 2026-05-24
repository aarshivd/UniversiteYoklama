'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, XCircle, CheckCircle, ArrowUpDown } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import { useTranslation } from '@/hooks/useTranslation';
import type { StudentCourseReport } from '@/types/report.types';

interface AllCoursesOverviewProps {
  courses: StudentCourseReport[];
}

type SortKey = 'course' | 'theoretical' | 'practical' | 'remainingTheoretical' | 'remainingPractical' | 'risk';
type SortDir = 'asc' | 'desc';

const riskOrder: Record<string, number> = {
  Devamsız: 0,
  Risk: 1,
  Güvenli: 2,
};

const getRiskBadge = (status: string, t: ReturnType<typeof useTranslation>['t']) => {
  if (status === 'Devamsız') {
    return (
      <Badge variant="error" size="sm" className="flex items-center gap-1 w-fit">
        <XCircle className="w-3 h-3" />
        {t('report.absentStatus')}
      </Badge>
    );
  }
  if (status === 'Risk') {
    return (
      <Badge variant="warning" size="sm" className="flex items-center gap-1 w-fit">
        <AlertTriangle className="w-3 h-3" />
        {t('report.critical')}
      </Badge>
    );
  }
  return (
    <Badge variant="success" size="sm" className="flex items-center gap-1 w-fit">
      <CheckCircle className="w-3 h-3" />
      {t('attendance.safe')}
    </Badge>
  );
};

const getPctColor = (pct: number): string => {
  if (pct >= 80) return 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400';
  if (pct >= 60) return 'text-mtu-gold-600 dark:text-mtu-gold-400';
  return 'text-mtu-orange-600 dark:text-mtu-orange-400';
};

const getRemainingColor = (rem: number): string => {
  if (rem <= 0) return 'text-mtu-orange-600 dark:text-mtu-orange-400 font-bold';
  if (rem <= 2) return 'text-mtu-orange-500 dark:text-mtu-orange-300 font-semibold';
  return 'text-mtu-gray-600 dark:text-mtu-gray-300';
};

export default function AllCoursesOverview({ courses }: Readonly<AllCoursesOverviewProps>) {
  const { t } = useTranslation();
  const [sortKey, setSortKey] = useState<SortKey>('risk');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sorted = useMemo(() => {
    return [...courses].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'course':
          cmp = a.courseName.localeCompare(b.courseName, 'tr');
          break;
        case 'theoretical':
          cmp = a.theoreticalAttendancePercentage - b.theoreticalAttendancePercentage;
          break;
        case 'practical':
          cmp = a.practicalAttendancePercentage - b.practicalAttendancePercentage;
          break;
        case 'remainingTheoretical':
          cmp = a.remainingTheoreticalAbsences - b.remainingTheoreticalAbsences;
          break;
        case 'remainingPractical':
          cmp = a.remainingPracticalAbsences - b.remainingPracticalAbsences;
          break;
        case 'risk':
          cmp = (riskOrder[a.status] ?? 3) - (riskOrder[b.status] ?? 3);
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [courses, sortKey, sortDir]);

  const SortButton = ({ colKey, label }: { colKey: SortKey; label: string }) => (
    <button
      type="button"
      onClick={() => handleSort(colKey)}
      className="flex items-center gap-1 text-xs font-semibold text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-turquoise-600 dark:hover:text-mtu-turquoise-400 transition-colors whitespace-nowrap"
    >
      {label}
      <ArrowUpDown className={`w-3 h-3 shrink-0 ${sortKey === colKey ? 'text-mtu-turquoise-500' : 'opacity-40'}`} />
    </button>
  );

  if (courses.length === 0) {
    return (
      <div className="text-center py-12 text-mtu-gray-500 dark:text-mtu-gray-400">
        {t('report.emptyTitle')}
      </div>
    );
  }

  return (
    <GlassCard variant="default" padding="none" className="overflow-hidden border border-mtu-navy-100/50 dark:border-white/10">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-mtu-navy-100/50 dark:border-white/10 bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/5">
              <th className="px-4 py-3 text-left">
                <SortButton colKey="course" label={t('courses.title')} />
              </th>
              <th className="px-4 py-3 text-center">
                <SortButton colKey="theoretical" label={t('attendance.theoretical') + ' %'} />
              </th>
              <th className="px-4 py-3 text-center">
                <SortButton colKey="practical" label={t('attendance.practical') + ' %'} />
              </th>
              <th className="px-4 py-3 text-center">
                <SortButton colKey="remainingTheoretical" label={t('report.remainingRights', { count: 'T' })} />
              </th>
              <th className="px-4 py-3 text-center">
                <SortButton colKey="remainingPractical" label={t('report.remainingRights', { count: 'P' })} />
              </th>
              <th className="px-4 py-3 text-center">
                <SortButton colKey="risk" label={t('common.status')} />
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((course) => (
              <tr
                key={course.courseId}
                className="border-b border-mtu-navy-100/30 dark:border-white/5 hover:bg-mtu-turquoise-50/30 dark:hover:bg-mtu-turquoise-500/5 transition-colors"
              >
                <td className="px-4 py-3">
                  <div>
                    <p className="font-medium text-mtu-navy-900 dark:text-white text-sm truncate max-w-[220px]">
                      {course.courseName}
                    </p>
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{course.courseCode}</p>
                  </div>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className={`font-semibold tabular-nums ${getPctColor(course.theoreticalAttendancePercentage)}`}>
                    %{course.theoreticalAttendancePercentage.toFixed(0)}
                  </span>
                  <span className="text-xs text-mtu-gray-400 ml-1">
                    ({course.attendedTheoreticalSessions}/{course.totalTheoreticalSessions})
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  {course.totalPracticalSessions > 0 ? (
                    <>
                      <span className={`font-semibold tabular-nums ${getPctColor(course.practicalAttendancePercentage)}`}>
                        %{course.practicalAttendancePercentage.toFixed(0)}
                      </span>
                      <span className="text-xs text-mtu-gray-400 ml-1">
                        ({course.attendedPracticalSessions}/{course.totalPracticalSessions})
                      </span>
                    </>
                  ) : (
                    <span className="text-mtu-gray-400 text-xs">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-center">
                  {course.theoreticalAbsenceLimit != null ? (
                    <span className={`tabular-nums text-sm ${getRemainingColor(course.remainingTheoreticalAbsences)}`}>
                      {course.remainingTheoreticalAbsences <= 0 ? t('risk.noRights') : course.remainingTheoreticalAbsences}
                    </span>
                  ) : (
                    <span className="text-mtu-gray-400 text-xs">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-center">
                  {course.practicalAbsenceLimit != null && course.totalPracticalSessions > 0 ? (
                    <span className={`tabular-nums text-sm ${getRemainingColor(course.remainingPracticalAbsences)}`}>
                      {course.remainingPracticalAbsences <= 0 ? t('risk.noRights') : course.remainingPracticalAbsences}
                    </span>
                  ) : (
                    <span className="text-mtu-gray-400 text-xs">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-center">
                  {getRiskBadge(course.status, t)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}
