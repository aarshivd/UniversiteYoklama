'use client';

import { motion } from 'framer-motion';
import { AlertTriangle, Building, Users, TrendingDown } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { FacultyAttendanceSummary } from '@/types/admin.types';
import type { StudentAtRiskDetail } from '@/types/report.types';

interface RiskAnalysisPanelProps {
  faculties: FacultyAttendanceSummary[];
  studentsAtRisk: StudentAtRiskDetail[];
  isLoading: boolean;
}

export default function RiskAnalysisPanel({
  faculties,
  studentsAtRisk,
  isLoading,
}: RiskAnalysisPanelProps) {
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

  // Faculties with low attendance
  const lowAttendanceFaculties = faculties.filter((f) => f.attendanceRate < 70);

  // Use studentsAtRisk data if available, otherwise calculate from faculties
  const totalRiskStudents = studentsAtRisk.length > 0
    ? studentsAtRisk.length
    : faculties.reduce((sum, f) => sum + f.studentsAtRisk, 0);

  // Risk levels
  const criticalFaculties = faculties.filter((f) => f.attendanceRate < 50);
  const warningFaculties = faculties.filter(
    (f) => f.attendanceRate >= 50 && f.attendanceRate < 70
  );

  return (
    <GlassCard variant="strong" padding="md">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-red-500/20">
          <AlertTriangle className="w-5 h-5 text-red-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold">Risk Analizi</h3>
          <p className="text-sm text-mtu-gray-400">Dikkat gerektiren alanlar</p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-center">
          <TrendingDown className="w-6 h-6 text-red-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{criticalFaculties.length}</p>
          <p className="text-xs text-mtu-gray-400">Kritik Fakülte</p>
        </div>
        <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-center">
          <AlertTriangle className="w-6 h-6 text-yellow-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{warningFaculties.length}</p>
          <p className="text-xs text-mtu-gray-400">Uyarı</p>
        </div>
        <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/20 text-center">
          <Users className="w-6 h-6 text-orange-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{totalRiskStudents}</p>
          <p className="text-xs text-mtu-gray-400">Riskli Öğrenci</p>
        </div>
      </div>

      {/* Low Attendance Faculties */}
      {lowAttendanceFaculties.length > 0 ? (
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-mtu-gray-400 mb-3">
            Düşük Katılımlı Fakülteler
          </h4>
          {lowAttendanceFaculties.map((faculty, index) => (
            <motion.div
              key={faculty.facultyId}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.2,
                delay: reducedMotion ? 0 : index * 0.05,
              }}
              className="flex items-center justify-between p-3 rounded-lg bg-white/5"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-red-500/20">
                  <Building className="w-4 h-4 text-red-400" />
                </div>
                <div>
                  <p className="text-white font-medium">{faculty.facultyName}</p>
                  <p className="text-xs text-mtu-gray-400">
                    {faculty.studentsAtRisk} riskli öğrenci
                  </p>
                </div>
              </div>
              <Badge
                variant={faculty.attendanceRate < 50 ? 'error' : 'warning'}
                size="sm"
              >
                %{faculty.attendanceRate.toFixed(1)}
              </Badge>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="p-4 rounded-full bg-green-500/20 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-green-400" />
          </div>
          <p className="text-white font-medium">Tüm Fakülteler İyi Durumda</p>
          <p className="text-sm text-mtu-gray-400 mt-1">
            Kritik seviyede fakülte bulunmuyor
          </p>
        </div>
      )}
    </GlassCard>
  );
}
