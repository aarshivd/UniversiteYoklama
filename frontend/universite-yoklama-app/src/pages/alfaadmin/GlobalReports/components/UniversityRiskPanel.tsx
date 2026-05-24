'use client';


import { motion } from 'framer-motion';
import { AlertTriangle, Building2, ShieldCheck } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { useTranslation } from '@/hooks/useTranslation';
import type { FacultyRiskData } from '../types';
import type { StudentAtRiskDetail } from '@/types/report.types';

interface UniversityRiskPanelProps {
  riskByFaculty: FacultyRiskData[];
  studentsAtRisk: StudentAtRiskDetail[];
  isLoading?: boolean;
}

const getRiskColor = (riskCount: number, total: number): 'success' | 'warning' | 'error' => {
  if (total === 0) return 'success';
  const ratio = riskCount / total;
  if (ratio >= 0.15) return 'error';
  if (ratio >= 0.05) return 'warning';
  return 'success';
};

const getRiskBorderColor = (riskCount: number, total: number): string => {
  if (total === 0 || riskCount === 0) return 'border-l-mtu-turquoise-400 bg-mtu-turquoise-100/40 dark:bg-mtu-turquoise-500/8';
  const ratio = riskCount / total;
  if (ratio >= 0.15) return 'border-l-mtu-orange-500 bg-mtu-orange-100/40 dark:bg-mtu-orange-500/8';
  if (ratio >= 0.05) return 'border-l-mtu-gold-500 bg-mtu-gold-100/40 dark:bg-mtu-gold-500/8';
  return 'border-l-mtu-turquoise-400 bg-mtu-turquoise-100/40 dark:bg-mtu-turquoise-500/8';
};

const getRiskNumberColor = (riskCount: number, total: number): string => {
  if (total === 0 || riskCount === 0) return 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400';
  const ratio = riskCount / total;
  if (ratio >= 0.15) return 'text-mtu-orange-600 dark:text-mtu-orange-400';
  if (ratio >= 0.05) return 'text-mtu-gold-600 dark:text-mtu-gold-400';
  return 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400';
};

const getRiskBadgeVariant = (riskCount: number, total: number): 'success' | 'error' | 'warning' => {
  if (total === 0 || riskCount === 0) return 'success';
  const ratio = riskCount / total;
  if (ratio >= 0.15) return 'error';
  if (ratio >= 0.05) return 'warning';
  return 'success';
};

export default function UniversityRiskPanel({
  riskByFaculty,
  studentsAtRisk,
  isLoading,
}: UniversityRiskPanelProps) {
  const { t } = useTranslation();
  const totalRisk = studentsAtRisk.length;

  if (isLoading) {
    return (
      <GlassCard variant="light" padding="md">
        <div className="animate-pulse">
          <div className="h-6 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-40 mb-4" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-mtu-navy-50/30 dark:bg-white/5 rounded-xl" />
            ))}
          </div>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" padding="md">
      {}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-gradient-to-br from-mtu-orange-100 to-mtu-orange-50 dark:from-mtu-orange-500/20 dark:to-mtu-orange-400/10 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20">
            <AlertTriangle className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">{t('report.riskStatus')}</h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              {t('report.facultyAbsenceDistribution')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {totalRisk > 0 ? (
            <Badge variant="error" size="sm">
              <AlertTriangle className="w-3 h-3 mr-1" />
              {t('report.absentStudentsBadgeFull', { count: totalRisk })}
            </Badge>
          ) : (
            <Badge variant="success" size="sm">
              <ShieldCheck className="w-3 h-3 mr-1" />
              {t('report.noRisk')}
            </Badge>
          )}
        </div>
      </div>

      {}
      {riskByFaculty.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {riskByFaculty.map((faculty, index) => {
            const riskPercent = faculty.totalStudents > 0
              ? Math.round((faculty.riskCount / faculty.totalStudents) * 100)
              : 0;

            return (
              <motion.div
                key={faculty.facultyName}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
                className={`p-4 rounded-xl border-l-4 border border-mtu-navy-100/30 dark:border-white/10 ${getRiskBorderColor(faculty.riskCount, faculty.totalStudents)}`}
              >
                <div className="flex items-center justify-between gap-1.5 mb-2">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <Building2 className="w-3.5 h-3.5 text-mtu-navy-500 dark:text-mtu-gray-400 flex-shrink-0" />
                    <span className="text-xs text-mtu-navy-700 dark:text-mtu-gray-300 font-medium truncate">
                      {faculty.facultyName}
                    </span>
                  </div>
                  {(() => {
                    const variant = getRiskBadgeVariant(faculty.riskCount, faculty.totalStudents);
                    const ratio = faculty.totalStudents > 0 ? faculty.riskCount / faculty.totalStudents : 0;
                    const label = (faculty.totalStudents === 0 || faculty.riskCount === 0)
                      ? t('report.clean')
                      : ratio >= 0.15
                        ? t('report.critical')
                        : ratio >= 0.05
                          ? t('report.warning')
                          : t('report.clean');
                    return <Badge variant={variant} size="xs">{label}</Badge>;
                  })()}
                </div>
                <div className="flex items-end justify-between mb-3">
                  <span className={`text-2xl font-bold ${getRiskNumberColor(faculty.riskCount, faculty.totalStudents)}`}>
                    {faculty.riskCount}
                  </span>
                  <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                    {t('report.studentsOf', { count: faculty.totalStudents })}
                  </span>
                </div>
                <ProgressBar
                  value={riskPercent}
                  size="sm"
                  color={getRiskColor(faculty.riskCount, faculty.totalStudents)}
                  showPercentage
                />
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <ShieldCheck className="w-10 h-10 text-mtu-turquoise-400 dark:text-mtu-turquoise-500 mb-3" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('report.noRiskData')}</p>
        </div>
      )}
    </GlassCard>
  );
}

