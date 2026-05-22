'use client';

import {
  BookOpen,
  User,
  Users,
  Calendar,
  Edit,
  Trash2,
  Eye,
  MoreVertical,
  Copy,
} from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { useTranslation } from '@/hooks/useTranslation';
import type { Course } from '../types';
import { DAYS_OF_WEEK } from '../types';

interface CourseTableProps {
  courses: Course[];
  isLoading: boolean;
  onView: (course: Course) => void;
  onEdit: (course: Course) => void;
  onDelete: (course: Course) => void;
  onManageStudents: (course: Course) => void;
  onCopyToSemester?: (course: Course) => void;
}

export default function CourseTable({
  courses,
  isLoading,
  onView,
  onEdit,
  onDelete,
  onManageStudents,
  onCopyToSemester,
}: CourseTableProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (courses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-mtu-gray-400">
        <BookOpen className="w-12 h-12 mb-4 opacity-50" />
        <p className="text-lg font-medium">{t('course.notFound')}</p>
        <p className="text-sm">{t('course.notFoundDesc')}</p>
      </div>
    );
  }

  const getCourseTypeLabel = (type: string) => {
  
    switch (type) {
      case 'Theoretical':
        return { label: 'Teorik', variant: 'primary' as const };
      case 'Practical':
        return { label: 'Uygulama', variant: 'warning' as const };
      case 'Both':
        return { label: 'Karma', variant: 'default' as const };
      default:
        return { label: type, variant: 'default' as const };
    }
  };

  const formatSchedule = (course: Course) => {
  
    if (course.scheduleSummary) return course.scheduleSummary;
    if (!course.sessionTemplates || course.sessionTemplates.length === 0)
      return 'Program yok';

    return course.sessionTemplates
      .slice(0, 2)
      .map((t) => {
  
        const day = DAYS_OF_WEEK.find((d) => d.value === t.dayOfWeek)?.label || '';
        return `${day.slice(0, 3)} ${t.startTime}`;
      })
      .join(', ');
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-mtu-navy-100/30 dark:border-white/10 bg-mtu-navy-50/30 dark:bg-white/2">
            <th className="text-left py-4 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Ders
            </th>
            <th className="text-left py-4 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Öğretmen
            </th>
            <th className="text-left py-4 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Tip
            </th>
            <th className="text-left py-4 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Öğrenci
            </th>
            <th className="text-left py-4 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Program
            </th>
            <th className="text-right py-4 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              <div className="flex items-center justify-end gap-1">
                <MoreVertical className="w-4 h-4" />
                İşlemler
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course) => {

            const typeInfo = getCourseTypeLabel(course.courseType);
            return (
              <tr
                key={course.id}
                className="border-b border-mtu-navy-100/20 dark:border-white/5 hover:bg-mtu-navy-50/40 dark:hover:bg-white/8 transition-all duration-200 animate-in fade-in"
              >
                {}
                <td className="py-4 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 flex items-center justify-center shadow-sm">
                      <BookOpen className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                    </div>
                    <div>
                      <p className="font-medium text-mtu-navy-800 dark:text-white">{course.courseName}</p>
                      <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{course.courseCode}</p>
                    </div>
                  </div>
                </td>

                {}
                <td className="py-4 px-4">
                  <div className="flex items-center gap-2 text-mtu-gray-600 dark:text-mtu-gray-300">
                    <User className="w-4 h-4 text-mtu-gray-500" />
                    <span>{course.teacherName}</span>
                  </div>
                </td>

                {}
                <td className="py-4 px-4">
                  <Badge variant={typeInfo.variant} size="xs">
                    {typeInfo.label}
                  </Badge>
                </td>

                {}
                <td className="py-4 px-4">
                  <div className="flex items-center gap-2 text-mtu-gray-600 dark:text-mtu-gray-300">
                    <Users className="w-4 h-4 text-mtu-gray-500" />
                    <span>{course.studentCount}</span>
                  </div>
                </td>

                {}
                <td className="py-4 px-4">
                  <div className="flex items-center gap-2 text-mtu-gray-500 dark:text-mtu-gray-400 text-sm">
                    <Calendar className="w-4 h-4" />
                    <span className="truncate max-w-32">{formatSchedule(course)}</span>
                  </div>
                </td>

                {}
                <td className="py-4 px-4">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onView(course)}
                      title="Detay"
                      aria-label="Detay"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onManageStudents(course)}
                      title="Öğrenciler"
                      aria-label="Öğrenciler"
                    >
                      <Users className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onEdit(course)}
                      title="Düzenle"
                      aria-label="Düzenle"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    {onCopyToSemester && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onCopyToSemester(course)}
                        className="text-mtu-turquoise-500 hover:text-mtu-turquoise-400 hover:bg-mtu-turquoise-500/10"
                        title="Sonraki döneme kopyala"
                        aria-label="Sonraki döneme kopyala"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDelete(course)}
                      className="text-mtu-orange-500 hover:text-mtu-orange-400 hover:bg-mtu-orange-500/10"
                      title="Sil"
                      aria-label="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="h-16 bg-white/5 rounded-lg animate-pulse" />
      ))}
    </div>
  );
}

