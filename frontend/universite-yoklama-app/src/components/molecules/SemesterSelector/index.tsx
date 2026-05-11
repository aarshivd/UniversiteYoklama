'use client';


import { Calendar } from 'lucide-react';
import { Select } from '@/components/atoms/Select';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { useSemesters } from '@/hooks/useSemesters';
import { cn } from '@/utils/cn';
import type { Semester } from '@/types/semester.types';


export interface SemesterSelectorProps {

  value: number | null;

  onChange: (semesterId: number | null) => void;

  showCurrentBadge?: boolean;

  includeAllOption?: boolean;

  className?: string;

  showLabel?: boolean;

  label?: string;

  compact?: boolean;

  disabled?: boolean;
}



function getStatusVariant(status: Semester['status']): 'success' | 'warning' | 'default' {
  switch (status) {
  
    case 'Aktif':
      return 'success';
    case 'Gelecek':
      return 'warning';
    case 'Geçmiş':
      return 'default';
    default:
      return 'default';
  }
}


function getSemesterLabel(semester: Semester, showCurrentBadge: boolean): string {
  let label = semester.name;
  if (showCurrentBadge && semester.isCurrent) {
  
    label += ' (Aktif)';
  }
  return label;
}



export function SemesterSelector({
  value,
  onChange,
  showCurrentBadge = true,
  includeAllOption = false,
  className,
  showLabel = false,
  label = 'Dönem',
  compact = false,
  disabled = false,
}: SemesterSelectorProps) {
  const { semesters, isLoading, isError } = useSemesters();

  if (isLoading) {
  
    return (
      <div className={cn('flex items-center gap-2', className)}>
        <Spinner size="sm" />
        {!compact && <span className="text-sm text-mtu-gray-400">Dönemler yükleniyor...</span>}
      </div>
    );
  }

  if (isError) {
  
    return (
      <div className={cn('flex items-center gap-2 text-mtu-orange-600 dark:text-mtu-orange-400', className)}>
        <Calendar className="w-4 h-4" />
        {!compact && <span className="text-sm">Dönemler yüklenemedi</span>}
      </div>
    );
  }

  const options = [
    ...(includeAllOption ? [{ value: '', label: 'Tüm Dönemler', icon: <Calendar className="w-4 h-4 text-mtu-turquoise-500" /> }] : []),
    ...semesters.map((semester) => ({
      value: semester.id.toString(),
      label: getSemesterLabel(semester, showCurrentBadge),
      icon: <Calendar className="w-4 h-4 text-mtu-turquoise-500" />
    })),
  ];

  const selectedSemester = semesters.find((s) => s.id === value);

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {}
      {showLabel && (
        <label className="text-sm font-medium text-mtu-gray-600 dark:text-mtu-gray-400 flex items-center gap-2">
          <Calendar className="w-4 h-4" />
          {label}
        </label>
      )}

      {}
      <Select
        value={value?.toString() || ''}
        onChange={(val) => onChange(val ? parseInt(String(val), 10) : null)}
        options={options}
        disabled={disabled || semesters.length === 0}
        placeholder="Dönem seçin..."
        variant="glass-light"
        size={compact ? 'sm' : 'md'}
        searchable={false}
        className={cn(compact && 'min-w-[200px]')}
      />

      {}
      {selectedSemester && !compact && (
        <div className="flex items-center gap-2 mt-1">
          <Badge variant={getStatusVariant(selectedSemester.status)} size="sm">
            {selectedSemester.status}
          </Badge>
          <span className="text-xs text-mtu-gray-500">
            {new Date(selectedSemester.startDate).toLocaleDateString('tr-TR')} -
            {new Date(selectedSemester.endDate).toLocaleDateString('tr-TR')}
          </span>
        </div>
      )}
    </div>
  );
}

export default SemesterSelector;

