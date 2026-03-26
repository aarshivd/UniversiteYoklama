'use client';


import { Filter, Calendar, BookOpen, AlertTriangle, X, Search, Layers } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Select } from '@/components/atoms/Select';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import type { ReportFilters as FilterType } from '../types';
import { DATE_RANGE_OPTIONS } from '../types';
import type { RiskLevel } from '@/types/report.types';

interface ReportFiltersProps {
  filters: FilterType;
  courses: { id: number; courseCode: string; courseName: string }[];
  onChange: (filters: FilterType) => void;
}

const VALID_RISK_LEVELS = ['Critical', 'High', 'Medium', 'Low'] as const;
const VALID_DATE_RANGES = ['week', 'month', 'semester', 'year', 'custom'] as const;

const isValidRiskLevel = (value: string): value is RiskLevel => {
  
  return (VALID_RISK_LEVELS as readonly string[]).includes(value);
};

const isValidDateRange = (value: string): value is FilterType['dateRange'] => {
  
  return VALID_DATE_RANGES.includes(value as FilterType['dateRange']);
};

/** Safely parse course ID from string */
const parseCourseId = (value: string): number | undefined => {
  
  if (!value) return undefined;
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
};

export default function ReportFilters({
  filters,
  courses,
  onChange,
}: ReportFiltersProps) {
  const { t } = useTranslation();

  const RISK_OPTIONS = [
    { value: '', label: t('admin.allRiskLevels') },
    { value: 'Critical', label: t('admin.riskCritical') },
    { value: 'High', label: t('admin.riskHigh') },
    { value: 'Medium', label: t('admin.riskMedium') },
    { value: 'Low', label: t('admin.riskLow') },
  ];

  const hasFilters = filters.courseId || filters.riskLevel || filters.startDate || filters.endDate || filters.searchText || filters.courseType;

  const clearFilters = () => {

    onChange({
      dateRange: 'month',
      startDate: undefined,
      endDate: undefined,
      courseId: undefined,
      riskLevel: undefined,
      searchText: undefined,
      courseType: undefined,
    });
  };

  const courseOptions = [
    { value: '', label: t('admin.allCourses') },
    ...courses.map((c) => ({
      value: c.id.toString(),
      label: `${c.courseCode} - ${c.courseName}`,
    })),
  ];

  const dateRangeOptions = DATE_RANGE_OPTIONS.map((opt) => ({
    value: opt.value,
    label: opt.label,
  }));

  return (
    <GlassCard variant="strong" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
      <div className="flex items-center gap-2 mb-4">
        <Filter className="w-4 h-4 text-mtu-turquoise-400" />
        <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">{t('admin.filters')}</span>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="ml-auto text-mtu-gray-400 hover:text-mtu-navy-700 dark:hover:text-white"
          >
            <X className="w-4 h-4 mr-1" />
            {t('common.clear')}
          </Button>
        )}
      </div>

      {/* Search bar */}
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
          <Input
            value={filters.searchText || ''}
            onChange={(e) =>
              onChange({ ...filters, searchText: e.target.value || undefined })
            }
            placeholder={t('admin.searchCoursesTeachers')}
            className="pl-10"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Date Range Preset */}
        <div>
          <label className="flex items-center gap-1 text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1">
            <Calendar className="w-3 h-3" />
            {t('admin.dateRange')}
          </label>
          <Select
            value={filters.dateRange}
            onChange={(val) => {
  
              const strVal = String(val);
              if (!isValidDateRange(strVal)) return;

              const newFilters: FilterType = {
                ...filters,
                dateRange: strVal,
              };

              // Clear custom dates if not custom
              if (strVal !== 'custom') {
                newFilters.startDate = undefined;
                newFilters.endDate = undefined;
              }

              onChange(newFilters);
            }}
            options={dateRangeOptions}
          />
        </div>

        {/* Custom Date Range */}
        {filters.dateRange === 'custom' && (
          <>
            <div>
              <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">{t('admin.startDate')}</label>
              <Input
                type="date"
                value={filters.startDate || ''}
                onChange={(e) =>
                  onChange({ ...filters, startDate: e.target.value || undefined })
                }
              />
            </div>
            <div>
              <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">{t('admin.endDate')}</label>
              <Input
                type="date"
                value={filters.endDate || ''}
                onChange={(e) =>
                  onChange({ ...filters, endDate: e.target.value || undefined })
                }
              />
            </div>
          </>
        )}

        {/* Course Filter */}
        <div>
          <label className="flex items-center gap-1 text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1">
            <BookOpen className="w-3 h-3" />
            {t('admin.course')}
          </label>
          <Select
            value={filters.courseId?.toString() || ''}
            onChange={(val) =>
              onChange({ ...filters, courseId: parseCourseId(String(val)) })
            }
            options={courseOptions}
            searchable
          />
        </div>

        {/* Course Type Filter */}
        <div>
          <label className="flex items-center gap-1 text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1">
            <Layers className="w-3 h-3" />
            {t('admin.courseType')}
          </label>
          <Select
            value={filters.courseType || ''}
            onChange={(val) => {

              const strVal = String(val);
              onChange({ ...filters, courseType: strVal || undefined });
            }}
            options={[
              { value: '', label: t('admin.allTypes') },
              { value: 'Theoretical', label: t('courses.theoretical') },
              { value: 'Practical', label: t('courses.practical') },
            ]}
          />
        </div>

        {/* Risk Level Filter */}
        <div>
          <label className="flex items-center gap-1 text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1">
            <AlertTriangle className="w-3 h-3" />
            {t('admin.riskLevel')}
          </label>
          <Select
            value={filters.riskLevel || ''}
            onChange={(val) => {
  
              const strVal = String(val);
              const riskLevel = strVal && isValidRiskLevel(strVal) ? strVal : undefined;
              onChange({ ...filters, riskLevel });
            }}
            options={RISK_OPTIONS}
          />
        </div>
      </div>
    </GlassCard>
  );
}
