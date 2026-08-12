'use client';


import { useState, useMemo, useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronUp, ChevronDown, ChevronsUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { cva, type VariantProps } from 'class-variance-authority';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/utils/cn';
import { Button } from '@/components/atoms/Button';
import { Checkbox } from '@/components/atoms/Checkbox';
import { Select } from '@/components/atoms/Select';
import { TableSkeleton } from '@/components/atoms/Skeleton';
import { EmptyState } from '@/components/molecules/EmptyState';

export interface Column<T> {
  id: string;
  header: string | ReactNode;
  accessor: keyof T | ((row: T) => ReactNode);
  sortable?: boolean;
  width?: string;
  minWidth?: string;
  align?: 'left' | 'center' | 'right';
  cell?: (value: unknown, row: T, index: number) => ReactNode;
  headerClassName?: string;
  cellClassName?: string;
}

export interface PaginationConfig {
  page: number;
  pageSize: number;
  totalCount: number;
  pageSizeOptions?: number[];
}

export interface SortConfig {
  column: string;
  direction: 'asc' | 'desc';
}

export interface DataTableProps<T> extends VariantProps<typeof tableVariants> {
  data: T[];
  columns: Column<T>[];

  rowKey?: keyof T | ((row: T) => string);

  sortable?: boolean;
  defaultSort?: SortConfig;
  onSort?: (config: SortConfig) => void;

  pagination?: PaginationConfig;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;

  selectable?: boolean;
  selectedRows?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;

  isLoading?: boolean;
  emptyState?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;

  onRowClick?: (row: T) => void;
  rowClassName?: string | ((row: T, index: number) => string);

  stickyHeader?: boolean;
  maxHeight?: string;
  virtualized?: boolean;
  virtualRowHeight?: number;
  className?: string;
  containerClassName?: string;
}

const tableVariants = cva('w-full border-collapse', {
  variants: {
    variant: {
      default: '',
      glass: 'backdrop-blur-md',
      striped: '',
      bordered: '',
    },
    size: {
      sm: '',
      md: '',
      lg: '',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'md',
  },
});

const cellSizeClasses = {
  sm: 'px-3 py-2 text-sm',
  md: 'px-4 py-3',
  lg: 'px-6 py-4 text-lg',
};

const alignClasses = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

function getRowKey<T>(row: T, rowKey: DataTableProps<T>['rowKey'], index: number): string {
  if (!rowKey) return String(index);
  if (typeof rowKey === 'function') return rowKey(row);
  return String(row[rowKey]);
}

function getCellValue<T>(row: T, accessor: Column<T>['accessor']): unknown {
  if (typeof accessor === 'function') return accessor(row);
  return row[accessor];
}

function SortIcon({ direction }: Readonly<{ direction?: 'asc' | 'desc' }>) {
  if (!direction) {
    return <ChevronsUpDown className="w-4 h-4 opacity-50" />;
  }
  return direction === 'asc' ? (
    <ChevronUp className="w-4 h-4" />
  ) : (
    <ChevronDown className="w-4 h-4" />
  );
}

interface PaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  pageSizeOptions: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

function Pagination({
  page,
  pageSize,
  totalCount,
  pageSizeOptions,
  onPageChange,
  onPageSizeChange,
}: Readonly<PaginationProps>) {
  const { t } = useTranslation();
  const totalPages = Math.ceil(totalCount / pageSize);
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalCount);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-3 border-t border-mtu-gray-200 dark:border-mtu-navy-700">
      <div className="flex items-center gap-2 text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
        <span>{t('components.dataTable.rowsPerPage')}:</span>
        <Select
          options={pageSizeOptions.map((size) => ({
            value: size,
            label: String(size),
          }))}
          value={pageSize}
          onChange={(val) => onPageSizeChange(Number(val))}
          size="sm"
          className="w-20"
        />
      </div>

      <div className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
        {totalCount > 0 ? `${start}-${end} ${t('components.dataTable.totalRecords')} ${totalCount}` : `0 ${t('components.dataTable.totalRecords')}`}
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label={t('components.dataTable.previousPage')}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>

        {totalPages <= 5 ? (
          Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Button
              key={p}
              variant={p === page ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => onPageChange(p)}
              className="min-w-[32px]"
            >
              {p}
            </Button>
          ))
        ) : (
          <>
            <Button
              variant={page === 1 ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => onPageChange(1)}
              className="min-w-[32px]"
            >
              1
            </Button>
            {page > 3 && <span className="px-2 text-mtu-gray-400">...</span>}
            {page > 2 && page < totalPages && (
              <Button
                variant="primary"
                size="sm"
                className="min-w-[32px]"
              >
                {page}
              </Button>
            )}
            {page < totalPages - 2 && <span className="px-2 text-mtu-gray-400">...</span>}
            <Button
              variant={page === totalPages ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => onPageChange(totalPages)}
              className="min-w-[32px]"
            >
              {totalPages}
            </Button>
          </>
        )}

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Sonraki sayfa"
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  sortable = false,
  defaultSort,
  onSort,
  pagination,
  onPageChange,
  onPageSizeChange,
  selectable = false,
  selectedRows = [],
  onSelectionChange,
  isLoading = false,
  emptyState,
  emptyTitle = 'Veri bulunamadı',
  emptyDescription = 'Görüntülenecek kayıt bulunmuyor.',
  onRowClick,
  rowClassName,
  variant = 'default',
  size = 'md',
  stickyHeader = false,
  maxHeight,
  virtualized = false,
  virtualRowHeight = 52,
  className,
  containerClassName,
}: Readonly<DataTableProps<T>>) {
  const [sortConfig, setSortConfig] = useState<SortConfig | undefined>(defaultSort);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleSort = useCallback(
    (columnId: string) => {
  
      const newConfig: SortConfig = {
        column: columnId,
        direction:
          sortConfig?.column === columnId && sortConfig.direction === 'asc'
            ? 'desc'
            : 'asc',
      };
      setSortConfig(newConfig);
      onSort?.(newConfig);
    },
    [sortConfig, onSort]
  );

  const sortedData = useMemo(() => {
  
    if (onSort || !sortConfig || !sortable) return data;

    const column = columns.find(c => c.id === sortConfig.column);
    if (!column || typeof column.accessor === 'function') return data;

    const key = column.accessor as keyof T;

    return [...data].sort((a, b) => {
  
      const aVal = a[key];
      const bVal = b[key];

      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;

      let comparison = 0;
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        comparison = aVal.localeCompare(bVal, 'tr');
      } else if (typeof aVal === 'number' && typeof bVal === 'number') {
        comparison = aVal - bVal;
      } else if (typeof aVal === 'boolean' && typeof bVal === 'boolean') {
        comparison = Number(aVal) - Number(bVal);
      } else {
        comparison = String(aVal).localeCompare(String(bVal), 'tr');
      }

      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });
  }, [data, sortConfig, sortable, columns, onSort]);

  const allRowKeys = useMemo(
    () => sortedData.map((row, index) => getRowKey(row, rowKey, index)),
    [sortedData, rowKey]
  );

  const isAllSelected = useMemo(
    () => allRowKeys.length > 0 && allRowKeys.every((key) => selectedRows.includes(key)),
    [allRowKeys, selectedRows]
  );

  const isIndeterminate = useMemo(
    () => selectedRows.length > 0 && !isAllSelected,
    [selectedRows, isAllSelected]
  );

  const handleSelectAll = useCallback(() => {
  
    if (isAllSelected) {
      onSelectionChange?.([]);
    } else {
      onSelectionChange?.(allRowKeys);
    }
  }, [isAllSelected, allRowKeys, onSelectionChange]);

  const handleSelectRow = useCallback(
    (rowId: string) => {
  
      const newSelection = selectedRows.includes(rowId)
        ? selectedRows.filter((id) => id !== rowId)
        : [...selectedRows, rowId];
      onSelectionChange?.(newSelection);
    },
    [selectedRows, onSelectionChange]
  );

  const sizeClass = cellSizeClasses[size || 'md'];

  const rowVirtualizer = useVirtualizer({
    count: sortedData.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => virtualRowHeight,
    overscan: 8,
    enabled: virtualized,
  });

  if (isLoading) {
    return (
      <div className={cn('rounded-xl overflow-hidden', containerClassName)}>
        <TableSkeleton rows={pagination?.pageSize ?? 5} columns={columns.length + (selectable ? 1 : 0)} />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className={cn('rounded-xl overflow-hidden', containerClassName)}>
        {emptyState ?? (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            className="py-12"
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-xl overflow-hidden',
        'bg-white dark:bg-mtu-navy-900',
        'border border-mtu-gray-200 dark:border-mtu-navy-700',
        variant === 'glass' && 'backdrop-blur-md bg-white/80 dark:bg-mtu-navy-900/80',
        containerClassName
      )}
    >
      <div
        ref={scrollContainerRef}
        className={cn('overflow-auto', maxHeight && `max-h-[${maxHeight}]`)}
        style={maxHeight ? { maxHeight } : undefined}
      >
        <table className={cn(tableVariants({ variant, size }), className)}>
          <thead
            className={cn(
              'bg-mtu-gray-50 dark:bg-mtu-navy-800',
              stickyHeader && 'sticky top-0 z-10'
            )}
          >
            <tr>
              {selectable && (
                <th className={cn(sizeClass, 'w-12')}>
                  <Checkbox
                    checked={isAllSelected}
                    indeterminate={isIndeterminate}
                    onChange={handleSelectAll}
                    aria-label="Tümünü seç"
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.id}
                  className={cn(
                    sizeClass,
                    alignClasses[column.align || 'left'],
                    'font-semibold text-mtu-navy-700 dark:text-mtu-gray-300',
                    'border-b border-mtu-gray-200 dark:border-mtu-navy-700',
                    column.sortable && sortable && 'cursor-pointer select-none hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-700',
                    column.headerClassName
                  )}
                  style={{
                    width: column.width,
                    minWidth: column.minWidth,
                  }}
                  onClick={
                    column.sortable && sortable
                      ? () => handleSort(column.id)
                      : undefined
                  }
                >
                  <div className="flex items-center gap-2">
                    <span>{column.header}</span>
                    {column.sortable && sortable && (
                      <SortIcon
                        direction={
                          sortConfig?.column === column.id
                            ? sortConfig.direction
                            : undefined
                        }
                      />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody
            style={virtualized ? { height: `${rowVirtualizer.getTotalSize()}px`, position: 'relative' } : undefined}
          >
            {virtualized ? (
              rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const row = sortedData[virtualRow.index]!;
                const rowId = getRowKey(row, rowKey, virtualRow.index);
                const isSelected = selectedRows.includes(rowId);
                const customRowClass =
                  typeof rowClassName === 'function'
                    ? rowClassName(row, virtualRow.index)
                    : rowClassName;
                return (
                  <tr
                    key={rowId}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                    className={cn(
                      'border-b border-mtu-gray-100 dark:border-mtu-navy-800',
                      'hover:bg-mtu-gray-50 dark:hover:bg-mtu-navy-800/50',
                      'transition-colors',
                      isSelected && 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/20',
                      onRowClick && 'cursor-pointer',
                      customRowClass
                    )}
                    onClick={() => onRowClick?.(row)}
                  >
                    {selectable && (
                      <td className={cn(sizeClass, 'w-12')} onClick={(e) => e.stopPropagation()}>
                        <Checkbox checked={isSelected} onChange={() => handleSelectRow(rowId)} aria-label={`Satır ${virtualRow.index + 1} seç`} />
                      </td>
                    )}
                    {columns.map((column) => {
                      const value = getCellValue(row, column.accessor);
                      const cellContent = column.cell ? column.cell(value, row, virtualRow.index) : (value as ReactNode);
                      return (
                        <td key={column.id} className={cn(sizeClass, alignClasses[column.align || 'left'], 'text-mtu-navy-900 dark:text-white', column.cellClassName)}>
                          {cellContent}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            ) : (
              <AnimatePresence mode="popLayout">
                {sortedData.map((row, index) => {

                  const rowId = getRowKey(row, rowKey, index);
                  const isSelected = selectedRows.includes(rowId);
                  const customRowClass =
                    typeof rowClassName === 'function'
                      ? rowClassName(row, index)
                      : rowClassName;

                  return (
                    <motion.tr
                      key={rowId}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.15, delay: index * 0.02 }}
                      className={cn(
                        'border-b border-mtu-gray-100 dark:border-mtu-navy-800',
                        'hover:bg-mtu-gray-50 dark:hover:bg-mtu-navy-800/50',
                        'transition-colors',
                        variant === 'striped' &&
                          index % 2 === 1 &&
                          'bg-mtu-gray-50/50 dark:bg-mtu-navy-800/30',
                        isSelected && 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/20',
                        onRowClick && 'cursor-pointer',
                        customRowClass
                      )}
                      onClick={() => onRowClick?.(row)}
                    >
                      {selectable && (
                        <td
                          className={cn(sizeClass, 'w-12')}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            checked={isSelected}
                            onChange={() => handleSelectRow(rowId)}
                            aria-label={`Satır ${index + 1} seç`}
                          />
                        </td>
                      )}
                      {columns.map((column) => {

                        const value = getCellValue(row, column.accessor);
                        const cellContent = column.cell
                          ? column.cell(value, row, index)
                          : (value as ReactNode);

                        return (
                          <td
                            key={column.id}
                            className={cn(
                              sizeClass,
                              alignClasses[column.align || 'left'],
                              'text-mtu-navy-900 dark:text-white',
                              column.cellClassName
                            )}
                          >
                            {cellContent}
                          </td>
                        );
                      })}
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            )}
          </tbody>
        </table>
      </div>

      {pagination && onPageChange && onPageSizeChange && (
        <Pagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalCount={pagination.totalCount}
          pageSizeOptions={pagination.pageSizeOptions ?? [10, 25, 50, 100]}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      )}
    </div>
  );
}

export { tableVariants };

