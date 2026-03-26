'use client';


import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Filter, X, RotateCcw } from 'lucide-react';
import { cva, type VariantProps } from 'class-variance-authority';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/utils/cn';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Checkbox } from '@/components/atoms/Checkbox';
import { DatePicker } from '@/components/atoms/DatePicker';
import { Badge } from '@/components/atoms/Badge';

// Types
export type FilterType = 'text' | 'select' | 'multiselect' | 'date' | 'daterange' | 'checkbox' | 'number';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterField {
  id: string;
  type: FilterType;
  label: string;
  placeholder?: string;
  options?: FilterOption[];
  defaultValue?: unknown;
  width?: string;
}

export interface FilterPanelProps extends VariantProps<typeof filterPanelVariants> {
  filters: FilterField[];
  values: Record<string, unknown>;
  onChange: (values: Record<string, unknown>) => void;
  onReset?: () => void;
  onApply?: () => void;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  showClearButton?: boolean;
  showApplyButton?: boolean;
  showActiveCount?: boolean;
  title?: string;
  className?: string;
}

const filterPanelVariants = cva(
  'rounded-2xl transition-all duration-300',
  {
    variants: {
      variant: {
        default: 'bg-white dark:bg-mtu-navy-900 border border-mtu-gray-200 dark:border-mtu-navy-700',
        glass: 'backdrop-blur-md bg-white/80 dark:bg-mtu-navy-900/80 border border-white/20 dark:border-white/10',
        card: 'bg-white dark:bg-mtu-navy-900 shadow-lg',
        minimal: 'bg-transparent',
      },
      layout: {
        horizontal: '',
        vertical: '',
        grid: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      layout: 'horizontal',
    },
  }
);

const layoutClasses = {
  horizontal: 'flex flex-wrap items-end gap-4',
  vertical: 'flex flex-col gap-4',
  grid: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4',
};

// Single Filter Field Component
interface FilterFieldComponentProps {
  field: FilterField;
  value: unknown;
  onChange: (value: unknown) => void;
}

function FilterFieldComponent({ field, value, onChange }: Readonly<FilterFieldComponentProps>) {
  switch (field.type) {
    case 'text':
      return (
        <div className={cn('flex-1 min-w-[200px]', field.width && `w-[${field.width}]`)}>
          <Input
            label={field.label}
            placeholder={field.placeholder}
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            inputSize="md"
          />
        </div>
      );

    case 'number':
      return (
        <div className={cn('flex-1 min-w-[150px]', field.width && `w-[${field.width}]`)}>
          <Input
            type="number"
            label={field.label}
            placeholder={field.placeholder}
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            inputSize="md"
          />
        </div>
      );

    case 'select':
      return (
        <div className={cn('flex-1 min-w-[200px]', field.width && `w-[${field.width}]`)}>
          <Select
            label={field.label}
            placeholder={field.placeholder ?? 'Seçiniz'}
            options={field.options ?? []}
            value={(value as string) ?? ''}
            onChange={(val) => onChange(val)}
          />
        </div>
      );

    case 'multiselect':
      return (
        <div className={cn('flex-1 min-w-[200px]', field.width && `w-[${field.width}]`)}>
          <Select
            label={field.label}
            placeholder={field.placeholder ?? 'Seçiniz'}
            options={field.options ?? []}
            value={(value as string) ?? ''}
            onChange={(val) => onChange(val)}
          />
        </div>
      );

    case 'date':
      return (
        <div className={cn('flex-1 min-w-[200px]', field.width && `w-[${field.width}]`)}>
          <DatePicker
            label={field.label}
            placeholder={field.placeholder}
            value={value as Date | undefined}
            onChange={(date) => onChange(date)}
          />
        </div>
      );

    case 'checkbox':
      return (
        <div className={cn('flex items-center', field.width && `w-[${field.width}]`)}>
          <Checkbox
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
            label={field.label}
          />
        </div>
      );

    default:
      return null;
  }
}

// Main FilterPanel Component
export function FilterPanel({
  filters,
  values,
  onChange,
  onReset,
  onApply,
  variant = 'default',
  layout = 'horizontal',
  collapsible = false,
  defaultCollapsed = false,
  showClearButton = true,
  showApplyButton = false,
  showActiveCount = true,
  title,
  className,
}: Readonly<FilterPanelProps>) {
  const { t } = useTranslation();
  const finalTitle = title || t('components.filterPanel.title');
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

  const handleFieldChange = useCallback(
    (fieldId: string, value: unknown) => {
  
      onChange({
        ...values,
        [fieldId]: value,
      });
    },
    [values, onChange]
  );

  const handleReset = useCallback(() => {
  
    const resetValues: Record<string, unknown> = {};
    filters.forEach((filter) => {
  
      resetValues[filter.id] = filter.defaultValue ?? (filter.type === 'checkbox' ? false : '');
    });
    onChange(resetValues);
    onReset?.();
  }, [filters, onChange, onReset]);

  // Count active filters
  const activeFilterCount = Object.entries(values).filter(([key, val]) => {
  
    const filter = filters.find((f) => f.id === key);
    if (!filter) return false;
    if (filter.type === 'checkbox') return val === true;
    if (Array.isArray(val)) return val.length > 0;
    return val !== '' && val !== null && val !== undefined;
  }).length;

  return (
    <div className={cn(filterPanelVariants({ variant }), className)}>
      {/* Header */}
      {(collapsible || title) && (
        <div
          className={cn(
            'flex items-center justify-between px-4 py-3',
            collapsible && 'cursor-pointer select-none',
            !isCollapsed && 'border-b border-mtu-gray-200 dark:border-mtu-navy-700'
          )}
          onClick={collapsible ? () => setIsCollapsed(!isCollapsed) : undefined}
        >
          <div className="flex items-center gap-3">
            <Filter className="w-5 h-5 text-mtu-turquoise-500" />
            <span className="font-semibold text-mtu-navy-900 dark:text-white">{finalTitle}</span>
            {showActiveCount && activeFilterCount > 0 && (
              <Badge variant="primary" size="sm">
                {activeFilterCount}
              </Badge>
            )}
          </div>

          {collapsible && (
            <motion.div
              animate={{ rotate: isCollapsed ? 0 : 180 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown className="w-5 h-5 text-mtu-gray-400" />
            </motion.div>
          )}
        </div>
      )}

      {/* Content */}
      <AnimatePresence initial={false}>
        {!isCollapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="p-4">
              {/* Filter Fields */}
              <div className={cn(layoutClasses[layout || 'horizontal'])}>
                {filters.map((filter) => (
                  <FilterFieldComponent
                    key={filter.id}
                    field={filter}
                    value={values[filter.id]}
                    onChange={(value) => handleFieldChange(filter.id, value)}
                  />
                ))}
              </div>

              {/* Actions */}
              {(showClearButton || showApplyButton) && (
                <div className="flex items-center justify-end gap-3 mt-4 pt-4 border-t border-mtu-gray-200 dark:border-mtu-navy-700">
                  {showClearButton && activeFilterCount > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleReset}
                      leftIcon={<RotateCcw className="w-4 h-4" />}
                    >
                      {t('components.filterPanel.clearFilters')}
                    </Button>
                  )}
                  {showApplyButton && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={onApply}
                    >
                      {t('components.filterPanel.applyFilters')}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Compact Filter Bar (for inline filtering)
interface FilterBarProps {
  filters: FilterField[];
  values: Record<string, unknown>;
  onChange: (values: Record<string, unknown>) => void;
  onClear?: () => void;
  className?: string;
}

export function FilterBar({
  filters,
  values,
  onChange,
  onClear,
  className,
}: Readonly<FilterBarProps>) {
  const handleFieldChange = useCallback(
    (fieldId: string, value: unknown) => {
  
      onChange({
        ...values,
        [fieldId]: value,
      });
    },
    [values, onChange]
  );

  const activeFilters = Object.entries(values).filter(([key, val]) => {
  
    const filter = filters.find((f) => f.id === key);
    if (!filter) return false;
    if (filter.type === 'checkbox') return val === true;
    if (Array.isArray(val)) return val.length > 0;
    return val !== '' && val !== null && val !== undefined;
  });

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      {filters.slice(0, 3).map((filter) => (
        <div key={filter.id} className="flex-shrink-0">
          <FilterFieldComponent
            field={filter}
            value={values[filter.id]}
            onChange={(value) => handleFieldChange(filter.id, value)}
          />
        </div>
      ))}

      {activeFilters.length > 0 && onClear && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          leftIcon={<X className="w-4 h-4" />}
        >
          Temizle ({activeFilters.length})
        </Button>
      )}
    </div>
  );
}

export { filterPanelVariants };
