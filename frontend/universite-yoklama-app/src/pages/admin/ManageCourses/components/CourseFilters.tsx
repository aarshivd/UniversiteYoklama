'use client';

import { useTranslation } from '@/hooks/useTranslation';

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
  const { t } = useTranslation();
  const activeFilterCount = [
    filters.search,
    filters.teacherId,
    filters.courseType,
  ].filter(Boolean).length;

  const clearFilters = () => {
  
    onChange({
      search: '',
      teacherId: null,
      courseType: null,
    });
  };

  const teacherOptions = [
    { value: '', label: t('admin.allTeachersFilter') },
    ...teachers.map((t) => ({
      value: t.id.toString(),
      label: `${t.firstName} ${t.lastName}`,
    })),
  ];

  const courseTypeOptions = [
    { value: '', label: t('admin.allTypesFilter') },
    ...COURSE_TYPES.map((t) => ({ value: t.value, label: t.label })),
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
          placeholder={t('admin.searchCourse')}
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

      {/* Filter indicator and Clear Filters */}
      <div className="flex items-center gap-2">
        {activeFilterCount > 0 && (
          <>
            <Badge variant="primary" size="sm" className="flex items-center gap-1">
              <Filter className="w-3 h-3" />
              {activeFilterCount} {t('admin.filterCount')}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-mtu-gray-400 hover:text-white"
            >
              <X className="w-4 h-4 mr-1" />
              {t('admin.clearFilters')}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
