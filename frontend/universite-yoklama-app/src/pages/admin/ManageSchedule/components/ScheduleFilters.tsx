'use client';

import { Search, X, Filter } from 'lucide-react';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { ScheduleFilters as FilterType } from '../types';

interface ScheduleFiltersProps {
  filters: FilterType;
  courses: { id: number; courseCode: string; courseName: string }[];
  teachers: { id: number; firstName: string; lastName: string }[];
  classrooms: { id: number; name: string; buildingName: string }[];
  onChange: (filters: FilterType) => void;
}

export default function ScheduleFilters({
  filters,
  courses,
  teachers,
  classrooms,
  onChange,
}: ScheduleFiltersProps) {
  const hasFilters =
    filters.courseId || filters.teacherId || filters.classroomId || filters.sessionType;

  const clearFilters = () => {
    onChange({
      courseId: undefined,
      teacherId: undefined,
      classroomId: undefined,
      sessionType: undefined,
    });
  };

  const courseOptions = [
    { value: '', label: 'Tüm Dersler' },
    ...courses.map((c) => ({
      value: c.id.toString(),
      label: `${c.courseCode} - ${c.courseName}`,
    })),
  ];

  const teacherOptions = [
    { value: '', label: 'Tüm Öğretmenler' },
    ...teachers.map((t) => ({
      value: t.id.toString(),
      label: `${t.firstName} ${t.lastName}`,
    })),
  ];

  const classroomOptions = [
    { value: '', label: 'Tüm Derslikler' },
    ...classrooms.map((c) => ({
      value: c.id.toString(),
      label: `${c.name} - ${c.buildingName}`,
    })),
  ];

  const sessionTypeOptions = [
    { value: '', label: 'Tüm Tipler' },
    { value: 'Theoretical', label: 'Teorik' },
    { value: 'Practical', label: 'Uygulama' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-mtu-gray-400">
          <Filter className="w-4 h-4" />
          <span className="text-sm">Filtreler</span>
        </div>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-mtu-gray-400 hover:text-white"
          >
            <X className="w-4 h-4 mr-1" />
            Temizle
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Course Filter */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Ders</label>
          <Select
            value={filters.courseId?.toString() || ''}
            onChange={(val) =>
              onChange({ ...filters, courseId: val ? parseInt(val) : undefined })
            }
            options={courseOptions}
          />
        </div>

        {/* Teacher Filter */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Öğretmen</label>
          <Select
            value={filters.teacherId?.toString() || ''}
            onChange={(val) =>
              onChange({ ...filters, teacherId: val ? parseInt(val) : undefined })
            }
            options={teacherOptions}
          />
        </div>

        {/* Classroom Filter */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Derslik</label>
          <Select
            value={filters.classroomId?.toString() || ''}
            onChange={(val) =>
              onChange({ ...filters, classroomId: val ? parseInt(val) : undefined })
            }
            options={classroomOptions}
          />
        </div>

        {/* Session Type Filter */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Oturum Tipi</label>
          <Select
            value={filters.sessionType || ''}
            onChange={(val) =>
              onChange({ ...filters, sessionType: val as any || undefined })
            }
            options={sessionTypeOptions}
          />
        </div>
      </div>
    </div>
  );
}
