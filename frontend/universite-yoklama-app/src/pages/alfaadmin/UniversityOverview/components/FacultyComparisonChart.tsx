'use client';

import { motion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Spinner } from '@/components/atoms/Spinner';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeTransition } from '@/utils/motion';
import type { FacultyAttendanceSummary } from '@/types/admin.types';

interface FacultyComparisonChartProps {
  faculties: FacultyAttendanceSummary[];
  isLoading: boolean;
}

const COLORS = [
  '#12A7CD',
  '#262F59',
  '#22c55e',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
];

export default function FacultyComparisonChart({
  faculties,
  isLoading,
}: FacultyComparisonChartProps) {
  const reducedMotion = usePrefersReducedMotion();

  if (isLoading) {
    return (
      <GlassCard variant="strong" padding="md">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  const sortedFaculties = [...faculties].sort(
    (a, b) => b.attendanceRate - a.attendanceRate
  );

  return (
    <GlassCard variant="strong" padding="md">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-blue-500/20">
          <BarChart3 className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold">Fakülte Karşılaştırması</h3>
          <p className="text-sm text-mtu-gray-400">Katılım oranlarına göre</p>
        </div>
      </div>

      <div className="space-y-4">
        {sortedFaculties.map((faculty, index) => {
          const color = COLORS[index % COLORS.length];

          return (
            <motion.div
              key={faculty.facultyId}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
              transition={safeTransition(reducedMotion, index * 0.05)}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-white font-medium truncate max-w-[200px]">
                  {faculty.facultyName}
                </span>
                <div className="flex items-center gap-3 text-xs text-mtu-gray-400">
                  <span>{faculty.studentCount} öğrenci</span>
                  <span className="font-medium text-white">
                    %{faculty.attendanceRate.toFixed(1)}
                  </span>
                </div>
              </div>
              <div className="relative h-6 bg-white/5 rounded-lg overflow-hidden">
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-lg"
                  style={{ backgroundColor: color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${faculty.attendanceRate}%` }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.5,
                    delay: reducedMotion ? 0 : index * 0.05,
                  }}
                />
                {faculty.deanName && (
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-mtu-gray-400">
                    {faculty.deanName}
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </GlassCard>
  );
}
