import { motion } from 'framer-motion';
import { Eye, RotateCcw, ShieldOff, ChevronLeft, ChevronRight, Monitor, Smartphone, AppWindow } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { Skeleton } from '@/components/atoms/Skeleton';
import { EmptyState } from '@/components/molecules/EmptyState';
import { getInitials } from '@/utils/formatters';
import { useFormatters } from '@/hooks/useFormatters';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { getPlatformBadgeClasses, getPlatformDisplayName } from '@/utils/platformDetection';
import type { StudentDeviceGroup } from '../types';

function PlatformIcon({ platform, className }: { platform?: string; className?: string }) {
  if (platform === 'Mobile') return <Smartphone className={className} />;
  if (platform === 'MobileWeb') return <AppWindow className={className} />;
  return <Monitor className={className} />;
}

function maxDate(dates: (string | undefined)[]): string | undefined {
  const ms = dates
    .map((d) => (d ? Date.parse(d) : NaN))
    .filter((n) => !Number.isNaN(n));
  if (ms.length === 0) return undefined;
  return new Date(Math.max(...ms)).toISOString();
}

interface Props {
  students: StudentDeviceGroup[];
  isLoading: boolean;
  totalCount: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onViewDetail: (student: StudentDeviceGroup) => void;
  onResetCredential: (student: StudentDeviceGroup) => void;
  onDeactivateDevice: (student: StudentDeviceGroup) => void;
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
  const { formatRelativeTime } = useFormatters();
  const totalPages = Math.ceil(totalCount / pageSize);

  if (isLoading && students.length === 0) {
    return (
      <div aria-busy="true" aria-live="polite">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full" role="grid" aria-label="Cihaz yönetimi öğrenci tablosu">
            <thead>
              <tr role="row" className="bg-gradient-to-r from-mtu-turquoise-100/80 to-transparent dark:from-mtu-turquoise-500/10 dark:to-transparent border-b border-mtu-turquoise-200/60 dark:border-mtu-turquoise-500/25">
                {Array.from({ length: 7 }).map((_, j) => (
                  <th key={j} role="columnheader" className="px-5 py-3.5">
                    <Skeleton size="sm" shape="text" className="w-20" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-mtu-gray-100 dark:divide-mtu-navy-700/50">
              {Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} role="row" aria-rowindex={i + 2}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j} role="gridcell" className="px-5 py-3.5">
                      <Skeleton size="sm" shape="text" className="w-full" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="md:hidden p-3 space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-3 rounded-xl border border-mtu-gray-200/60 dark:border-white/10 space-y-2">
              <div className="flex items-center gap-3">
                <Skeleton shape="circle" className="w-10 h-10 shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton size="sm" shape="text" className="w-2/3" />
                  <Skeleton size="xs" shape="text" className="w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (students.length === 0 && !isLoading) {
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
    <div aria-live="polite" aria-busy={isLoading}>
      {}
      <div className="md:hidden p-3 space-y-2">
        {students.map((student) => {
          const deviceCount = student.devices.length;
          const sortedByLastUsed = [...student.devices].sort((a, b) => {
            const ta = a.lastUsedAt ? Date.parse(a.lastUsedAt) : 0;
            const tb = b.lastUsedAt ? Date.parse(b.lastUsedAt) : 0;
            return tb - ta;
          });
          const primaryDevice = sortedByLastUsed[0];
          const lastUsedAt = maxDate(student.devices.map((d) => d.lastUsedAt));

          return (
            <div
              key={student.userId}
              className="p-3 rounded-xl bg-white/50 dark:bg-mtu-navy-800/40 border border-mtu-gray-200/60 dark:border-white/10"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-600 flex items-center justify-center text-white text-xs font-bold shadow-sm shrink-0">
                  {getInitials(student.fullName || '')}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-mtu-navy-900 dark:text-white truncate">
                    {student.fullName}
                  </p>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                    {student.studentNumber} {student.departmentName ? `• ${student.departmentName}` : ''}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {student.hasActiveCredential ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Kayıtlı
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                        Kayıtsız
                      </span>
                    )}
                    {deviceCount > 0 && primaryDevice && (
                      <span className="text-[11px] text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                        {deviceCount > 1 ? `${deviceCount} cihaz · ` : ''}{primaryDevice.deviceName || 'Adsız'}
                      </span>
                    )}
                    {lastUsedAt && (
                      <span className="text-[10px] text-mtu-gray-400 dark:text-mtu-gray-500">
                        {formatRelativeTime(lastUsedAt)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex justify-end gap-1.5">
                <button
                  onClick={() => onViewDetail(student)}
                  aria-label="Cihaz detayını görüntüle"
                  className="p-2 rounded-lg text-mtu-gray-500 hover:text-mtu-turquoise-600 hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-turquoise-500/10 transition-colors cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                </button>
                {student.hasActiveCredential && (
                  <>
                    <button
                      onClick={() => onResetCredential(student)}
                      aria-label="Tüm credential'ları sıfırla"
                      className="p-2 rounded-lg text-mtu-gray-500 hover:text-mtu-gold-600 hover:bg-mtu-gold-50 dark:hover:bg-mtu-gold-500/10 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeactivateDevice(student)}
                      aria-label={deviceCount > 1 ? 'Cihaz seçerek devre dışı bırak' : 'Cihazı devre dışı bırak'}
                      className="p-2 rounded-lg text-mtu-gray-500 hover:text-mtu-orange-600 hover:bg-mtu-orange-50 dark:hover:bg-mtu-orange-500/10 transition-colors cursor-pointer"
                    >
                      <ShieldOff className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {}
      <div className="hidden md:block overflow-x-auto">
        <table
          className="w-full"
          role="grid"
          aria-label="Cihaz yönetimi öğrenci tablosu"
          aria-rowcount={totalCount}
          aria-colcount={7}
        >
          <thead>
            <tr
              role="row"
              aria-rowindex={1}
              className="bg-gradient-to-r from-mtu-turquoise-100/80 to-transparent dark:from-mtu-turquoise-500/10 dark:to-transparent border-b border-mtu-turquoise-200/60 dark:border-mtu-turquoise-500/25"
            >
              <th role="columnheader" aria-colindex={1} className="px-5 py-3.5 text-left text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                Öğrenci
              </th>
              <th role="columnheader" aria-colindex={2} className="px-5 py-3.5 text-left text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                Bölüm
              </th>
              <th role="columnheader" aria-colindex={3} className="px-5 py-3.5 text-left text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                Cihaz
              </th>
              <th role="columnheader" aria-colindex={4} className="px-5 py-3.5 text-left text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                Platform
              </th>
              <th role="columnheader" aria-colindex={5} className="px-5 py-3.5 text-left text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                Son Kullanım
              </th>
              <th role="columnheader" aria-colindex={6} className="px-5 py-3.5 text-left text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                Durum
              </th>
              <th role="columnheader" aria-colindex={7} className="px-5 py-3.5 text-right text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 uppercase tracking-wider">
                İşlemler
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mtu-gray-100 dark:divide-mtu-navy-700/50">
            {students.map((student, index) => {
              const deviceCount = student.devices.length;
              const sortedByLastUsed = [...student.devices].sort((a, b) => {
                const ta = a.lastUsedAt ? Date.parse(a.lastUsedAt) : 0;
                const tb = b.lastUsedAt ? Date.parse(b.lastUsedAt) : 0;
                return tb - ta;
              });
              const primaryDevice = sortedByLastUsed[0];
              const lastUsedAt = maxDate(student.devices.map((d) => d.lastUsedAt));
              const uniquePlatforms = Array.from(
                new Set(student.devices.map((d) => d.platform).filter(Boolean) as string[])
              );

              return (
                <motion.tr
                  key={student.userId}
                  role="row"
                  aria-rowindex={(currentPage - 1) * pageSize + index + 2}
                  initial={reducedMotion ? undefined : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.025 }}
                  className="group hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/5 transition-all duration-200"
                >
                  {}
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

                  {}
                  <td className="px-5 py-3.5">
                    <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 truncate max-w-[180px]">
                      {student.departmentName || '—'}
                    </p>
                  </td>

                  {}
                  <td className="px-5 py-3.5">
                    {deviceCount === 0 ? (
                      <span className="text-sm text-mtu-gray-300 dark:text-mtu-gray-600">—</span>
                    ) : deviceCount === 1 && primaryDevice ? (
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/15 flex items-center justify-center shrink-0">
                          <PlatformIcon
                            platform={primaryDevice.platform}
                            className="w-3.5 h-3.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm text-mtu-navy-800 dark:text-mtu-gray-200 truncate">
                            {primaryDevice.deviceName || 'Adsız Cihaz'}
                          </p>
                          {primaryDevice.dpopThumbprintSuffix && (
                            <p className="text-[10px] text-mtu-gray-400 dark:text-mtu-gray-500 font-mono">
                              ...{primaryDevice.dpopThumbprintSuffix}
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-700 dark:text-mtu-turquoise-300 border border-mtu-turquoise-200 dark:border-mtu-turquoise-500/40">
                          {deviceCount} cihaz
                        </span>
                        {primaryDevice && (
                          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate max-w-[120px]">
                            {primaryDevice.deviceName || 'Adsız'}
                          </p>
                        )}
                      </div>
                    )}
                  </td>

                  {}
                  <td className="px-5 py-3.5">
                    {uniquePlatforms.length === 0 ? (
                      <span className="text-sm text-mtu-gray-300 dark:text-mtu-gray-600">—</span>
                    ) : (
                      <div className="flex items-center gap-1">
                        {uniquePlatforms.map((p) => (
                          <span
                            key={p}
                            title={getPlatformDisplayName(p)}
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${getPlatformBadgeClasses(p)}`}
                          >
                            <PlatformIcon platform={p} className="w-3 h-3" />
                          </span>
                        ))}
                      </div>
                    )}
                  </td>

                  {}
                  <td className="px-5 py-3.5">
                    {lastUsedAt ? (
                      <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300">
                        {formatRelativeTime(lastUsedAt)}
                      </p>
                    ) : (
                      <span className="text-sm text-mtu-gray-300 dark:text-mtu-gray-600">—</span>
                    )}
                  </td>

                  {}
                  <td className="px-5 py-3.5">
                    {student.hasActiveCredential ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Kayıtlı
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border border-gray-200 dark:border-gray-700">
                        Kayıtsız
                      </span>
                    )}
                  </td>

                  {}
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => onViewDetail(student)}
                        aria-label="Cihaz detayını görüntüle"
                        title="Detay Görüntüle"
                        className="p-1.5 rounded-lg text-mtu-gray-500 hover:text-mtu-turquoise-600 hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-turquoise-500/10 transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {student.hasActiveCredential && (
                        <>
                          <button
                            onClick={() => onResetCredential(student)}
                            aria-label="Tüm credential'ları sıfırla"
                            title="Tüm Credential'ları Sıfırla"
                            className="p-1.5 rounded-lg text-mtu-gray-500 hover:text-mtu-gold-600 hover:bg-mtu-gold-50 dark:hover:bg-mtu-gold-500/10 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeactivateDevice(student)}
                            aria-label={deviceCount > 1 ? 'Cihaz seçerek devre dışı bırak' : 'Cihazı devre dışı bırak'}
                            title={deviceCount > 1 ? 'Cihaz Seç → Deaktive Et' : 'Cihazı Deaktive Et'}
                            className="p-1.5 rounded-lg text-mtu-gray-500 hover:text-mtu-orange-600 hover:bg-mtu-orange-50 dark:hover:bg-mtu-orange-500/10 transition-colors cursor-pointer"
                          >
                            <ShieldOff className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {}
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
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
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

