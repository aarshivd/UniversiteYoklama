'use client';

import { motion } from 'framer-motion';
import { Building, Users, BookOpen, AlertTriangle, User } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { Spinner } from '@/components/atoms/Spinner';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { FacultyAttendanceSummary } from '@/types/admin.types';

interface FacultyOverviewCardsProps {
  faculties: FacultyAttendanceSummary[];
  isLoading: boolean;
}

export default function FacultyOverviewCards({
  faculties,
  isLoading,
}: Readonly<FacultyOverviewCardsProps>) {
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

  const getAttendanceVariant = (rate: number): 'success' | 'warning' | 'danger' => {
    if (rate >= 85) return 'success';
    if (rate >= 70) return 'warning';
    return 'danger';
  };

  if (isLoading) {
    return (
      <GlassCard variant="strong" padding="md">
        <output className="flex items-center justify-center py-12" aria-live="polite">
          <Spinner size="lg" />
          <span className="sr-only">Fakülte verileri yükleniyor...</span>
        </output>
      </GlassCard>
    );
  }

  if (faculties.length === 0) {
    return (
      <GlassCard variant="strong" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Building className="w-12 h-12 text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">Fakülte Bulunamadı</h3>
          <p className="text-mtu-gray-400">
            Henüz kayıtlı fakülte bulunmuyor.
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="strong" padding="md">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
          <Building className="w-5 h-5 text-mtu-turquoise-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold">Fakülte Özeti</h3>
          <p className="text-sm text-mtu-gray-400">{faculties.length} fakülte</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {faculties.map((faculty, index) => (
          <motion.div
            key={faculty.facultyId}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
          >
            <div className="p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h4 className="text-white font-medium truncate">{faculty.facultyName}</h4>
                  {faculty.facultyCode && (
                    <Badge variant="default" size="sm" className="mt-1">
                      {faculty.facultyCode}
                    </Badge>
                  )}
                </div>
                <ProgressRing
                  value={faculty.attendanceRate}
                  size="sm"
                  strokeWidth={4}
                  variant={getAttendanceVariant(faculty.attendanceRate)}
                  showValue
                />
              </div>

              {/* Dean Info */}
              {faculty.deanName && (
                <div className="flex items-center gap-2 mb-3 text-sm">
                  <User className="w-4 h-4 text-yellow-500" />
                  <span className="text-mtu-gray-300">{faculty.deanName}</span>
                </div>
              )}

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-white/5">
                  <div className="flex items-center justify-center gap-1 text-mtu-gray-400 text-xs mb-1">
                    <Building className="w-3 h-3" />
                  </div>
                  <p className="text-white font-semibold">{faculty.departmentCount}</p>
                  <p className="text-xs text-mtu-gray-500">Bölüm</p>
                </div>
                <div className="p-2 rounded-lg bg-white/5">
                  <div className="flex items-center justify-center gap-1 text-mtu-gray-400 text-xs mb-1">
                    <Users className="w-3 h-3" />
                  </div>
                  <p className="text-white font-semibold">{faculty.studentCount}</p>
                  <p className="text-xs text-mtu-gray-500">Öğrenci</p>
                </div>
                <div className="p-2 rounded-lg bg-white/5">
                  <div className="flex items-center justify-center gap-1 text-mtu-gray-400 text-xs mb-1">
                    <BookOpen className="w-3 h-3" />
                  </div>
                  <p className="text-white font-semibold">{faculty.courseCount}</p>
                  <p className="text-xs text-mtu-gray-500">Ders</p>
                </div>
              </div>

              {/* Risk indicator */}
              {faculty.studentsAtRisk > 0 && (
                <div className="mt-3 flex items-center gap-2 p-2 rounded-lg bg-red-500/10 border border-red-500/20">
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                  <span className="text-sm text-red-400">
                    {faculty.studentsAtRisk} riskli öğrenci
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}
