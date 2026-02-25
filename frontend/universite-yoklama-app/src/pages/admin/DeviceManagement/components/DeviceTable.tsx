import { motion } from 'framer-motion';
import { Eye, RotateCcw, ShieldOff, ChevronLeft, ChevronRight, Monitor } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { EmptyState } from '@/components/molecules/EmptyState';
import { formatRelativeTime, getInitials } from '@/utils/formatters';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { StudentDeviceOverview } from '../types';

interface Props {
  students: StudentDeviceOverview[];
  isLoading: boolean;
  totalCount: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onViewDetail: (student: StudentDeviceOverview) => void;
  onResetCredential: (student: StudentDeviceOverview) => void;
  onDeactivateDevice: (student: StudentDeviceOverview) => void;
}

export default function DeviceTable({
  students,
  isLoading,
  totalCount,
  currentPage,
  pageSize,
  onPageChange,
  onViewDetail,
  onResetCredential,
  onDeactivateDevice,
}: Props) {
  const reducedMotion = usePrefersReducedMotion();
  const totalPages = Math.ceil(totalCount / pageSize);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-3" />
          <p className="text-sm text-mtu-gray-400">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="py-8">
        <EmptyState
          title="Öğrenci bulunamadı"
          description="Arama kriterlerinize uygun öğrenci bulunmuyor."
          size="md"
        />
      </div>
    );
  }

  // Sayfa numaralari
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('..a');
      for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
        pages.push(i);
      }
      if (currentPage < totalPages - 2) pages.push('..b');
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div>
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gradient-to-r from-mtu-turquoise-100/80 to-transparent dark:from-mtu-turquoise-500/10 dark:to-transparent border-b border-mtu-turquoise-200/60 dark:border-mtu-turquoise-500/25">
              <th className="px-5 py-3.5 text-left text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                Öğrenci
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                Bölüm
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                Cihaz
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                Son Kullanım
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                Durum
              </th>
              <th className="px-5 py-3.5 text-right text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                İşlemler
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mtu-gray-100 dark:divide-mtu-navy-700/50">
            {students.map((student, index) => (
              <motion.tr
                key={student.userId}
                initial={reducedMotion ? undefined : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.025 }}
                className="group hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/5 transition-all duration-200"
              >
                {/* Öğrenci */}
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-600 flex items-center justify-center text-white text-xs font-bold shadow-sm shrink-0">
                      {getInitials(student.fullName || '')}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-mtu-navy-900 dark:text-white truncate">
                        {student.fullName}
                      </p>
                      <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                        {student.studentNumber}
                      </p>
                    </div>
                  </div>
                </td>

                {/* Bölüm */}
                <td className="px-5 py-3.5">
                  <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 truncate max-w-[180px]">
                    {student.departmentName || '—'}
                  </p>
                </td>

                {/* Cihaz */}
                <td className="px-5 py-3.5">
                  {student.hasActiveCredential ? (
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/15 flex items-center justify-center shrink-0">
                        <Monitor className="w-3.5 h-3.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm text-mtu-navy-800 dark:text-mtu-gray-200 truncate">
                          {student.deviceName || 'Adsız Cihaz'}
                        </p>
                        {student.dpopThumbprintSuffix && (
                          <p className="text-[10px] text-mtu-gray-400 dark:text-mtu-gray-500 font-mono">
                            ...{student.dpopThumbprintSuffix}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <span className="text-sm text-mtu-gray-300 dark:text-mtu-gray-600">—</span>
                  )}
                </td>

                {/* Son Kullanım */}
                <td className="px-5 py-3.5">
                  {student.lastUsedAt ? (
                    <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300">
                      {formatRelativeTime(student.lastUsedAt)}
                    </p>
                  ) : (
                    <span className="text-sm text-mtu-gray-300 dark:text-mtu-gray-600">—</span>
                  )}
                </td>

                {/* Durum */}
                <td className="px-5 py-3.5">
                  {student.hasActiveCredential ? (
                    <Badge variant="success" size="sm" dot dotPulse>
                      Aktif
                    </Badge>
                  ) : (
                    <Badge variant="secondary" size="sm">
                      Kayıtsız
                    </Badge>
                  )}
                </td>

                {/* İşlemler */}
                <td className="px-5 py-3.5">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => onViewDetail(student)}
                      title="Detay Görüntüle"
                      className="p-1.5 rounded-lg text-mtu-gray-500 hover:text-mtu-turquoise-600 hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-turquoise-500/10 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {student.hasActiveCredential && (
                      <>
                        <button
                          onClick={() => onResetCredential(student)}
                          title="Credential Sıfırla"
                          className="p-1.5 rounded-lg text-mtu-gray-500 hover:text-mtu-gold-600 hover:bg-mtu-gold-50 dark:hover:bg-mtu-gold-500/10 transition-colors"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeactivateDevice(student)}
                          title="Cihaz Deaktive Et"
                          className="p-1.5 rounded-lg text-mtu-gray-500 hover:text-mtu-orange-600 hover:bg-mtu-orange-50 dark:hover:bg-mtu-orange-500/10 transition-colors"
                        >
                          <ShieldOff className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-mtu-gray-100 dark:border-mtu-navy-700/50 bg-mtu-gray-50/50 dark:bg-mtu-navy-800/30">
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            <span className="font-medium text-mtu-navy-700 dark:text-mtu-gray-300">{totalCount}</span> öğrenci
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            {getPageNumbers().map((page) =>
              typeof page === 'string' ? (
                <span key={page} className="px-1.5 text-mtu-gray-400">...</span>
              ) : (
                <button
                  key={page}
                  onClick={() => onPageChange(page)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                    page === currentPage
                      ? 'bg-mtu-turquoise-500 text-white shadow-sm'
                      : 'text-mtu-gray-600 hover:bg-mtu-gray-100 dark:text-mtu-gray-400 dark:hover:bg-mtu-navy-700/50'
                  }`}
                >
                  {page}
                </button>
              )
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
