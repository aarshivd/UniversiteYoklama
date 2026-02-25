'use client';

import { Calendar, CheckCircle } from 'lucide-react';
import { Select } from '@/components/atoms/Select';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { useSemesters } from '@/hooks/useSemesters';
import { cn } from '@/utils/cn';
import type { Semester } from '@/types/semester.types';

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export interface SemesterSelectorProps {
  /** Seçili dönem ID */
  value: number | null;
  /** Dönem değiştiğinde çağrılır */
  onChange: (semesterId: number | null) => void;
  /** Aktif dönem badge'i göster */
  showCurrentBadge?: boolean;
  /** "Tüm Dönemler" seçeneği ekle */
  includeAllOption?: boolean;
  /** Ek CSS sınıfları */
  className?: string;
  /** Label göster */
  showLabel?: boolean;
  /** Label metni */
  label?: string;
  /** Compact mod (sadece ikon) */
  compact?: boolean;
  /** Disabled durumu */
  disabled?: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Dönem durumuna göre badge varyantı
 */
function getStatusVariant(status: Semester['status']): 'success' | 'warning' | 'gray' {
  switch (status) {
    case 'Aktif':
      return 'success';
    case 'Gelecek':
      return 'warning';
    case 'Geçmiş':
      return 'gray';
    default:
      return 'gray';
  }
}

/**
 * Dönem seçenek label'ı oluştur
 */
function getSemesterLabel(semester: Semester, showCurrentBadge: boolean): string {
  let label = semester.name;
  if (showCurrentBadge && semester.isCurrent) {
    label += ' (Aktif)';
  }
  return label;
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Dönem seçici bileşeni
 * Tüm sayfalarda dönem filtrelemesi için kullanılır
 *
 * @example
 * ```tsx
 * const [semesterId, setSemesterId] = useState<number | null>(null);
 *
 * <SemesterSelector
 *   value={semesterId}
 *   onChange={setSemesterId}
 *   showCurrentBadge
 *   includeAllOption
 * />
 * ```
 */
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

  // Loading state
  if (isLoading) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        <Spinner size="sm" />
        {!compact && <span className="text-sm text-mtu-gray-400">Dönemler yükleniyor...</span>}
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className={cn('flex items-center gap-2 text-mtu-orange-600 dark:text-mtu-orange-400', className)}>
        <Calendar className="w-4 h-4" />
        {!compact && <span className="text-sm">Dönemler yüklenemedi</span>}
      </div>
    );
  }

  // Seçenekleri oluştur
  const options = [
    ...(includeAllOption ? [{ value: '', label: 'Tüm Dönemler' }] : []),
    ...semesters.map((semester) => ({
      value: semester.id.toString(),
      label: getSemesterLabel(semester, showCurrentBadge),
    })),
  ];

  // Seçili dönem bilgisi
  const selectedSemester = semesters.find((s) => s.id === value);

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {/* Label */}
      {showLabel && (
        <label className="text-sm font-medium text-mtu-gray-600 dark:text-mtu-gray-400 flex items-center gap-2">
          <Calendar className="w-4 h-4" />
          {label}
        </label>
      )}

      {/* Select veya Compact View */}
      {compact ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            // Compact modda bir sonraki döneme geç
            const currentIndex = semesters.findIndex((s) => s.id === value);
            const nextIndex = (currentIndex + 1) % semesters.length;
            onChange(semesters[nextIndex]?.id || null);
          }}
          className={cn(
            'flex items-center gap-2 px-3 py-2 rounded-lg',
            'bg-mtu-navy-50/80 hover:bg-mtu-navy-100 dark:bg-white/5 dark:hover:bg-white/10 transition-colors',
            'border border-mtu-navy-200/50 dark:border-white/10',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          <Calendar className="w-4 h-4 text-mtu-turquoise-400" />
          {selectedSemester && (
            <>
              <span className="text-sm text-mtu-navy-900 dark:text-white">{selectedSemester.semesterCode}</span>
              {selectedSemester.isCurrent && (
                <CheckCircle className="w-3 h-3 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              )}
            </>
          )}
        </button>
      ) : (
        <Select
          value={value?.toString() || ''}
          onChange={(val) => onChange(val ? parseInt(val, 10) : null)}
          options={options}
          icon={<Calendar className="w-4 h-4" />}
          disabled={disabled || semesters.length === 0}
          placeholder="Dönem seçin..."
        />
      )}

      {/* Seçili dönem bilgisi */}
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
