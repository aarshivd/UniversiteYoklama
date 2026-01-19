'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Users,
  Calendar,
  TrendingUp,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Search,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Input } from '@/components/atoms/Input';
import { Spinner } from '@/components/atoms/Spinner';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import type { AdminCourseOverview } from '@/types/report.types';
import { CHART_COLORS } from '../types';

interface CoursePerformanceTableProps {
  courses: AdminCourseOverview[];
  isLoading?: boolean;
}

type SortField = 'courseName' | 'studentCount' | 'attendanceRate' | 'studentsAtRisk' | 'sessionCount';
type SortOrder = 'asc' | 'desc';

// Table columns configuration for dynamic colSpan
const TABLE_COLUMNS = [
  { key: 'courseName', label: 'Ders' },
  { key: 'studentCount', label: 'Öğrenci' },
  { key: 'sessionCount', label: 'Oturum' },
  { key: 'attendanceRate', label: 'Katılım' },
  { key: 'studentsAtRisk', label: 'Risk' },
  { key: 'lastSession', label: 'Son Oturum' },
] as const;

export default function CoursePerformanceTable({
  courses,
  isLoading,
}: CoursePerformanceTableProps) {
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('attendanceRate');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const filteredAndSortedCourses = courses
    .filter((course) => {
      if (!search) return true;
      const searchLower = search.toLowerCase();
      return (
        course.courseName.toLowerCase().includes(searchLower) ||
        course.courseCode.toLowerCase().includes(searchLower) ||
        course.teacherName.toLowerCase().includes(searchLower)
      );
    })
    .sort((a, b) => {
      const modifier = sortOrder === 'asc' ? 1 : -1;

      switch (sortField) {
        case 'courseName':
          return a.courseName.localeCompare(b.courseName) * modifier;
        case 'studentCount':
          return (a.studentCount - b.studentCount) * modifier;
        case 'attendanceRate':
          return (a.attendanceRate - b.attendanceRate) * modifier;
        case 'studentsAtRisk':
          return (a.studentsAtRisk - b.studentsAtRisk) * modifier;
        case 'sessionCount':
          return (a.sessionCount - b.sessionCount) * modifier;
        default:
          return 0;
      }
    });

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
    });
  };

  const getAttendanceColor = (rate: number) => {
    if (rate >= 80) return CHART_COLORS.success;
    if (rate >= 60) return CHART_COLORS.warning;
    return CHART_COLORS.danger;
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortOrder === 'asc' ? (
      <ChevronUp className="w-4 h-4 ml-1" />
    ) : (
      <ChevronDown className="w-4 h-4 ml-1" />
    );
  };

  if (isLoading) {
    return (
      <GlassCard variant="strong" padding="none">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="strong" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
              <BookOpen className="w-5 h-5 text-mtu-turquoise-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold">Ders Performansı</h3>
              <p className="text-sm text-mtu-gray-400">{courses.length} ders</p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ders veya öğretmen ara..."
              className="pl-10"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10 bg-white/5">
              <th
                className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400 cursor-pointer hover:text-white"
                onClick={() => handleSort('courseName')}
              >
                <div className="flex items-center">
                  Ders
                  <SortIcon field="courseName" />
                </div>
              </th>
              <th
                className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400 cursor-pointer hover:text-white"
                onClick={() => handleSort('studentCount')}
              >
                <div className="flex items-center justify-center">
                  <Users className="w-4 h-4 mr-1" />
                  Öğrenci
                  <SortIcon field="studentCount" />
                </div>
              </th>
              <th
                className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400 cursor-pointer hover:text-white"
                onClick={() => handleSort('sessionCount')}
              >
                <div className="flex items-center justify-center">
                  <Calendar className="w-4 h-4 mr-1" />
                  Oturum
                  <SortIcon field="sessionCount" />
                </div>
              </th>
              <th
                className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400 cursor-pointer hover:text-white"
                onClick={() => handleSort('attendanceRate')}
              >
                <div className="flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 mr-1" />
                  Katılım
                  <SortIcon field="attendanceRate" />
                </div>
              </th>
              <th
                className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400 cursor-pointer hover:text-white"
                onClick={() => handleSort('studentsAtRisk')}
              >
                <div className="flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 mr-1" />
                  Risk
                  <SortIcon field="studentsAtRisk" />
                </div>
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Son Oturum
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSortedCourses.length > 0 ? (
              filteredAndSortedCourses.map((course, index) => (
                <motion.tr
                  key={course.courseId}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.02 }}
                  className="border-b border-white/5 hover:bg-white/5 transition-colors"
                >
                  {/* Course Info */}
                  <td className="py-4 px-4">
                    <div>
                      <p className="text-white font-medium">{course.courseName}</p>
                      <p className="text-sm text-mtu-gray-400">
                        {course.courseCode} • {course.teacherName}
                      </p>
                    </div>
                  </td>

                  {/* Student Count */}
                  <td className="py-4 px-4 text-center">
                    <span className="text-white font-medium">{course.studentCount}</span>
                  </td>

                  {/* Session Count */}
                  <td className="py-4 px-4 text-center">
                    <span className="text-white font-medium">{course.sessionCount}</span>
                  </td>

                  {/* Attendance Rate */}
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-center gap-2">
                      <ProgressRing
                        value={course.attendanceRate}
                        size={36}
                        strokeWidth={3}
                        color={getAttendanceColor(course.attendanceRate)}
                      />
                      <span
                        className="text-sm font-medium"
                        style={{ color: getAttendanceColor(course.attendanceRate) }}
                      >
                        %{course.attendanceRate.toFixed(0)}
                      </span>
                    </div>
                  </td>

                  {/* Risk Count */}
                  <td className="py-4 px-4 text-center">
                    {course.studentsAtRisk > 0 ? (
                      <Badge
                        variant={course.studentsAtRisk > 5 ? 'error' : course.studentsAtRisk > 2 ? 'warning' : 'default'}
                        size="sm"
                      >
                        {course.studentsAtRisk} öğrenci
                      </Badge>
                    ) : (
                      <Badge variant="success" size="sm">
                        Risk yok
                      </Badge>
                    )}
                  </td>

                  {/* Last Session */}
                  <td className="py-4 px-4 text-center">
                    <span className="text-sm text-mtu-gray-400">
                      {formatDate(course.lastSessionDate)}
                    </span>
                  </td>
                </motion.tr>
              ))
            ) : (
              <tr>
                <td colSpan={TABLE_COLUMNS.length} className="py-12 text-center">
                  <BookOpen className="w-12 h-12 text-mtu-gray-500 mx-auto mb-4" />
                  <p className="text-mtu-gray-400">
                    {search ? 'Arama kriterlerine uygun ders bulunamadı' : 'Henüz ders kaydı yok'}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}
