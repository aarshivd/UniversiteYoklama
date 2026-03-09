'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  totalCount,
  pageSize,
  onPageChange,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalCount);

  // Build page number array with ellipsis
  const getPageNumbers = (): (number | 'ellipsis')[] => {
    const delta = 2;
    const pages: (number | 'ellipsis')[] = [];
    const left = Math.max(2, currentPage - delta);
    const right = Math.min(totalPages - 1, currentPage + delta);

    pages.push(1);

    if (left > 2) pages.push('ellipsis');

    for (let i = left; i <= right; i++) {
      pages.push(i);
    }

    if (right < totalPages - 1) pages.push('ellipsis');

    if (totalPages > 1) pages.push(totalPages);

    return pages;
  };

  const pageNumbers = getPageNumbers();

  const btnBase =
    'inline-flex items-center justify-center w-9 h-9 rounded-lg text-sm font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-400/50 disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className={cn('flex flex-col sm:flex-row items-center justify-between gap-3 pt-4', className)}>
      {/* Info */}
      <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 whitespace-nowrap">
        {totalCount > 0 ? (
          <>
            <span className="font-semibold text-mtu-navy-900 dark:text-white">{startItem}–{endItem}</span>
            {' / '}
            <span className="font-semibold text-mtu-navy-900 dark:text-white">{totalCount}</span>
            {' kayıt'}
          </>
        ) : (
          'Kayıt bulunamadı'
        )}
      </p>

      {/* Controls */}
      <div className="flex items-center gap-1">
        {/* Prev */}
        <button
          className={cn(btnBase, 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:bg-mtu-navy-50 dark:hover:bg-mtu-navy-800')}
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Önceki sayfa"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Page numbers */}
        {pageNumbers.map((page, idx) =>
          page === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="w-9 h-9 inline-flex items-center justify-center text-mtu-gray-400 text-sm"
            >
              …
            </span>
          ) : (
            <button
              key={page}
              className={cn(
                btnBase,
                page === currentPage
                  ? 'bg-mtu-turquoise-500 text-white shadow-sm shadow-mtu-turquoise-500/30'
                  : 'text-mtu-gray-600 dark:text-mtu-gray-300 hover:bg-mtu-navy-50 dark:hover:bg-mtu-navy-800'
              )}
              onClick={() => onPageChange(page)}
              aria-label={`Sayfa ${page}`}
              aria-current={page === currentPage ? 'page' : undefined}
            >
              {page}
            </button>
          )
        )}

        {/* Next */}
        <button
          className={cn(btnBase, 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:bg-mtu-navy-50 dark:hover:bg-mtu-navy-800')}
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Sonraki sayfa"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
