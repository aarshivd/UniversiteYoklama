'use client';


import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { Select } from '@/components/atoms/Select';
import type { SelectOption } from '@/components/atoms/Select';
import { cn } from '@/utils/cn';

export interface DependentSelectOption extends SelectOption {
  parentId?: string | number;
}

export interface DependentSelectProps {
  parentLabel: string;
  parentOptions: SelectOption[];
  parentValue?: string | number;
  onParentChange?: (value: string | number) => void;
  parentPlaceholder?: string;
  parentError?: string;

  childLabel: string;
  childOptions: DependentSelectOption[];
  childValue?: string | number;
  onChildChange?: (value: string | number) => void;
  childPlaceholder?: string;
  childError?: string;

  isLoadingChild?: boolean;

  layout?: 'horizontal' | 'vertical';
  className?: string;
}

export function DependentSelect({
  parentLabel,
  parentOptions,
  parentValue,
  onParentChange,
  parentPlaceholder = 'Seçiniz...',
  parentError,

  childLabel,
  childOptions,
  childValue,
  onChildChange,
  childPlaceholder = 'Önce üst kategori seçin',
  childError,

  isLoadingChild = false,
  layout = 'vertical',
  className,
}: DependentSelectProps) {
  const [internalParentValue, setInternalParentValue] = useState(parentValue);
  const [internalChildValue, setInternalChildValue] = useState(childValue);

  const filteredChildOptions = useMemo(() => {
  
    if (!internalParentValue) return [];
    return childOptions.filter((opt) => opt.parentId === internalParentValue);
  }, [childOptions, internalParentValue]);

  useEffect(() => {
  
    if (parentValue !== internalParentValue) {
      setInternalParentValue(parentValue);
    }
  }, [parentValue, internalParentValue]);

  useEffect(() => {
  
    if (childValue !== internalChildValue) {
      setInternalChildValue(childValue);
    }
  }, [childValue, internalChildValue]);

  const handleParentChange = (value: string | number) => {
  
    setInternalParentValue(value);
    setInternalChildValue(undefined);
    onParentChange?.(value);
    onChildChange?.(undefined as unknown as string | number);
  };

  const handleChildChange = (value: string | number) => {
  
    setInternalChildValue(value);
    onChildChange?.(value);
  };

  const isChildDisabled = !internalParentValue || isLoadingChild;

  return (
    <div
      className={cn(
        'w-full',
        layout === 'horizontal' ? 'grid md:grid-cols-2 gap-4' : 'space-y-4',
        className
      )}
    >
      {}
      <Select
        label={parentLabel}
        options={parentOptions}
        value={internalParentValue}
        onChange={handleParentChange}
        placeholder={parentPlaceholder}
        error={parentError}
      />

      {}
      <div className="relative">
        <Select
          label={childLabel}
          options={filteredChildOptions}
          value={internalChildValue}
          onChange={handleChildChange}
          placeholder={
            isLoadingChild
              ? 'Yükleniyor...'
              : !internalParentValue
              ? childPlaceholder
              : filteredChildOptions.length === 0
              ? 'Seçenek bulunamadı'
              : 'Seçiniz...'
          }
          error={childError}
          disabled={isChildDisabled}
        />

        {}
        <AnimatePresence>
          {isLoadingChild && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-white/50 dark:bg-mtu-navy-900/50 backdrop-blur-sm rounded-xl flex items-center justify-center pointer-events-none"
            >
              <Loader2 className="w-5 h-5 text-mtu-turquoise-500 animate-spin" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export interface FacultyDepartmentSelectProps {
  faculties: SelectOption[];
  departments: DependentSelectOption[];
  facultyValue?: number;
  departmentValue?: number;
  onFacultyChange?: (id: number) => void;
  onDepartmentChange?: (id: number) => void;
  facultyError?: string;
  departmentError?: string;
  isLoadingDepartments?: boolean;
  layout?: 'horizontal' | 'vertical';
  className?: string;
}

export function FacultyDepartmentSelect({
  faculties,
  departments,
  facultyValue,
  departmentValue,
  onFacultyChange,
  onDepartmentChange,
  facultyError,
  departmentError,
  isLoadingDepartments,
  layout,
  className,
}: FacultyDepartmentSelectProps) {
  return (
    <DependentSelect
      parentLabel="Fakülte"
      parentOptions={faculties}
      parentValue={facultyValue}
      onParentChange={(v) => onFacultyChange?.(v as number)}
      parentPlaceholder="Fakülte seçiniz"
      parentError={facultyError}

      childLabel="Bölüm"
      childOptions={departments}
      childValue={departmentValue}
      onChildChange={(v) => onDepartmentChange?.(v as number)}
      childPlaceholder="Önce fakülte seçin"
      childError={departmentError}

      isLoadingChild={isLoadingDepartments}
      layout={layout}
      className={className}
    />
  );
}

