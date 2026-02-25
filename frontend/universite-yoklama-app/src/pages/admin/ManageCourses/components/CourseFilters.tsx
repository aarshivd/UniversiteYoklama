'use client';

import { Search, Filter, X } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { CourseFiltersState, Teacher, CourseType } from '../types';
import { COURSE_TYPES } from '../types';

interface CourseFiltersProps {
  filters: CourseFiltersState;
  onChange: (filters: CourseFiltersState) => void;
  teachers: Teacher[];
}

export default function CourseFilters({
  filters,
  onChange,
  teachers,
}: CourseFiltersProps) {
  const activeFilterCount = [
    filters.search,
    filters.teacherId,
    filters.courseType,
    filters.isActive !== null,
  ].filter(Boolean).length;

  const clearFilters = () => {
    onChange({
      search: '',
      teacherId: null,
      courseType: null,
      isActive: null,
    });
  };

  const teacherOptions = [
    { value: '', label: 'Tüm Öğretmenler' },
    ...teachers.map((t) => ({
      value: t.id.toString(),
      label: `${t.firstName} ${t.lastName}`,
    })),
  ];

  const courseTypeOptions = [
    { value: '', label: 'Tüm Tipler' },
    ...COURSE_TYPES.map((t) => ({ value: t.value, label: t.label })),
  ];

  const statusOptions = [
    { value: '', label: 'Tüm Durumlar' },
    { value: 'true', label: 'Aktif' },
    { value: 'false', label: 'Pasif' },
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-4">
      {/* Search */}
      <div className="flex-1 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
        <Input
          variant="glass-light"
          glow
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder="Ders adı, kodu veya öğretmen ara..."
          className="pl-10"
        />
      </div>

      {/* Teacher Filter */}
      <div className="w-full lg:w-48">
        <Select
          variant="glass-light"
          value={filters.teacherId?.toString() || ''}
          onChange={(val) => {
            const strVal = typeof val === 'number' ? val.toString() : val;
            onChange({ ...filters, teacherId: strVal ? parseInt(strVal, 10) : null });
          }}
          options={teacherOptions}
        />
      </div>

      {/* Course Type Filter */}
      <div className="w-full lg:w-40">
        <Select
          variant="glass-light"
          value={filters.courseType || ''}
          onChange={(val) =>
            onChange({ ...filters, courseType: (val as CourseType) || null })
          }
          options={courseTypeOptions}
        />
      </div>

      {/* Status Filter */}
      <div className="w-full lg:w-36">
        <Select
          variant="glass-light"
          value={filters.isActive === null ? '' : filters.isActive.toString()}
          onChange={(val) =>
            onChange({
              ...filters,
              isActive: val === '' ? null : val === 'true',
            })
          }
          options={statusOptions}
        />
      </div>

      {/* Filter indicator and Clear Filters */}
      <div className="flex items-center gap-2">
        {activeFilterCount > 0 && (
          <>
            <Badge variant="primary" size="sm" className="flex items-center gap-1">
              <Filter className="w-3 h-3" />
              {activeFilterCount} Filtre
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-mtu-gray-400 hover:text-white"
            >
              <X className="w-4 h-4 mr-1" />
              Temizle
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
